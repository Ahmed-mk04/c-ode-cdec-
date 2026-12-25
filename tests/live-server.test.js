import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { randomUUID } from 'node:crypto';
import { createEmbeddedDatabase } from '../backend/src/live/database.js';
import { loadLiveConfig } from '../backend/src/live/config.js';
import { generateStarter } from '../frontend/src/features/admin/challenges/languages.js';

import { ahead, env, serve, stopClock, teamPassword } from './live-helpers.js';

describe('Live server', () => {
  let database; let live; let admin; const team = [];
  const definition = { name: 'addOne', parameters: [{ name: 'value', type: 'integer' }], returnType: 'integer' };
  const declaration = generateStarter(definition, 'python').split('\n').find((line) => line.includes('('));
  const challenge = (id, extra = {}) => ({
    id, title: `Title ${id}`, difficulty: 'Easy', phase: 'phase-one', wave: 'Wave 1', statement: `Statement ${id}`, constraints: 'None.',
    examples: [{ input: '1', output: '2', explanation: 'One more.' }], function: definition, templates: {},
    reference: { language: 'python', solution: 'SECRET-SOLUTION' },
    publicTests: [{ args: [1], expected: 2 }], hiddenTests: [{ args: [987654], expected: 987655 }],
    comparison: { mode: 'exact', tolerance: 0 },
    scoring: { initialPoints: 100, decayInterval: 60, decayAmount: 10, minimumPoints: 10, wrongPenalty: 5 }, ...extra,
  });
  const client = () => live.client({ declaration, challengePhase: 'phase-one' });
  const judge = (...args) => live.judge(...args);
  const settle = (verdict) => live.settle(verdict);
  const result = (verdict) => live.result(verdict);

  before(async () => {
    database = await createEmbeddedDatabase();
    live = await serve(database);
    admin = client();
    assert.equal((await admin.login(' ADMIN ', env.ADMIN_PASSWORD)).data.role, 'ADMIN');
    for (let index = 1; index <= 3; index += 1) {
      await admin.command('teams', 'create', { name: `Team ${index}`, members: ['A', 'B'], workstation: `PC-${index}`, account: 'Enabled', password: teamPassword, emblem: '' });
      team[index] = client();
      assert.equal((await team[index].login(`team  ${index}`, teamPassword)).status, 200);
    }
    await admin.command('competition', 'addWave', 'Wave 1');
    await admin.command('competition', 'addWave', 'Wave 2');
    await admin.command('challenges', 'importChallenges', [challenge('CASE-1'), challenge('CASE-2'), challenge('CASE-3', { wave: 'Wave 2' }), challenge('CASE-9', { phase: 'sudden-death', wave: '' })], 'published');
    await admin.command('competition', 'setParticipantMusicMuted', false);
  });
  after(async () => { stopClock(); live.stop(); await database.close(); });

  it('lists missing settings by name without revealing any value', () => {
    const { problems } = loadLiveConfig({ ADMIN_PASSWORD: 'short', JUDGE_TOKEN: env.JUDGE_TOKEN });
    assert.deepEqual(problems, ['DATABASE_URL is missing', 'ADMIN_PASSWORD must have at least 12 characters', 'PROJECTOR_PASSWORD is missing']);
  });

  it('protects accounts and cookies', async () => {
    const other = client();
    assert.deepEqual((await other.call('/api/health', null, { method: 'GET' })).data, { ok: true });
    assert.equal((await other.call('/api/sync')).status, 401);
    assert.equal((await other.login('Team 1', teamPassword)).data.error.code, 'SESSION_ACTIVE');
    assert.equal((await other.login('Team 1', 'wrong')).status, 401);
    assert.equal((await team[1].call('/api/sync', {}, { headers: { 'x-c-ode': '' } })).status, 403);
    assert.equal((await team[1].call('/api/sync', {}, { headers: { 'sec-fetch-site': 'cross-site' } })).status, 403);
    assert.equal((await team[1].call('/api/command', { target: 'competition', method: 'resetCompetition' })).status, 403);
    assert.equal((await admin.submit('CASE-1')).status, 403);
    assert.equal((await judge('claim', {}, 'wrong')).status, 401);
    for (let attempt = 0; attempt < 10; attempt += 1) await other.login('Team 2', 'wrong');
    assert.equal((await other.login('Team 2', 'wrong')).data.error.code, 'RATE_LIMITED');
    const projector = client();
    const { set } = await projector.login('projector', env.PROJECTOR_PASSWORD);
    assert.match(set, /HttpOnly/); assert.match(set, /SameSite=Strict/);
    const { rows } = await database.query('select password_hash from c_ode.credentials');
    assert.ok(rows.every((row) => row.password_hash.startsWith('scrypt$')));
    await assert.rejects(admin.command('teams', 'create', { name: 'Admin', members: ['A', 'B'], workstation: 'PC-X', account: 'Enabled', password: teamPassword }), (error) => error.fields.name.includes('reserved'));
    await assert.rejects(admin.command('teams', 'constructor'), { code: 'VALIDATION_ERROR' });
  });

  it('never sends secrets or locked cases to teams', async () => {
    await team[1].sync();
    const sent = JSON.stringify(team[1].state);
    assert.doesNotMatch(sent, /987654|SECRET-SOLUTION|Statement CASE|Title CASE|CASE-9|scrypt/);
    assert.equal(team[1].state.published.length, 3);
    assert.equal(team[1].state.challenges, null);
    assert.equal(team[1].state.teams.teams.find((entry) => entry.name === 'Team 2').workstation, '');
    await admin.command('competition', 'transition', 'startPhaseOne');
    await team[1].sync();
    assert.deepEqual(team[1].state.published.map((item) => item.title), ['Title CASE-1', 'Title CASE-2', 'Classified file']);
    assert.doesNotMatch(JSON.stringify(team[1].state), /987654|SECRET-SOLUTION/);
    assert.deepEqual((await team[1].sync()).keys, {});
  });

  it('accepts one submission at a time and scores in arrival order', async () => {
    const id = randomUUID();
    assert.equal((await team[1].submit('CASE-3')).data.error.code, 'SUBMISSION_CLOSED');
    assert.equal((await team[1].submit('CASE-1', { declaration: 'def other():' })).data.error.code, 'STALE_STATE');
    assert.equal((await team[1].submit('CASE-1', { id })).status, 202);
    assert.equal((await team[1].submit('CASE-1', { id })).status, 202);
    assert.equal((await team[1].submit('CASE-2')).data.error.code, 'SUBMISSION_IN_FLIGHT');
    ahead(61_000);
    const second = await team[2].submit('CASE-1');
    assert.deepEqual((await team[1].job(id)).data, { status: 'pending' });
    assert.equal((await team[2].job(id)).status, 404);
    const { data: { jobs } } = await judge('claim', { count: 16 });
    assert.deepEqual(jobs.map((job) => job.tests.length), [2, 2]);
    // The second team is judged first, but the first team still arrived first.
    for (const job of [...jobs].reverse()) await judge('complete', { id: job.id, lease: job.lease, result: result() });
    assert.equal((await team[1].job(id)).data.delta, 100);
    assert.equal((await team[2].job(second.data.id)).data.delta, 90);
    assert.deepEqual((await judge('complete', { id, lease: jobs[0].lease, result: result() })).data, { accepted: false });
    ahead(4000);
    assert.equal((await team[1].submit('CASE-1')).data.error.code, 'CONFLICT');
  });

  it('applies the penalty and the cooldown, and hides other teams’ details', async () => {
    const { data } = await team[1].submit('CASE-2', { code: 'PRIVATE-CODE' });
    await settle('runtime-error');
    const verdict = (await team[1].job(data.id)).data;
    assert.equal(verdict.delta, -5);
    assert.equal(verdict.result.stderr, 'Traceback');
    assert.equal((await team[1].submit('CASE-2')).data.error.code, 'COOLDOWN_ACTIVE');
    await team[2].sync();
    assert.doesNotMatch(JSON.stringify(team[2].state), /PRIVATE-CODE|Traceback/);
    assert.equal(team[2].state.scores.teams.find((entry) => entry.name === 'Team 1').points, 95);
    await admin.sync();
    const record = admin.state.scores.submissions[0];
    assert.equal(record.simulated, false);
    assert.equal((await admin.call(`/api/submissions/${record.id}/source`, null, { method: 'GET' })).data.code, 'PRIVATE-CODE');
    assert.equal((await team[2].call(`/api/submissions/${record.id}/source`, null, { method: 'GET' })).status, 403);
    ahead(4000);
  });

  it('retries a failing judge, then closes the submission without penalty', async () => {
    const { data } = await team[1].submit('CASE-2');
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const { data: { jobs: [job] } } = await judge('claim', { count: 1 });
      await judge('complete', { id: job.id, lease: job.lease, error: true });
    }
    const verdict = (await team[1].job(data.id)).data;
    assert.equal(verdict.result.verdict, 'internal-error');
    assert.equal(verdict.delta, 0);
    ahead(4000);
    // A judge that disappears gives the work back after its lease.
    const lost = (await team[1].submit('CASE-2')).data.id;
    await judge('claim', { count: 1 });
    assert.deepEqual((await judge('claim', { count: 1 })).data.jobs, []);
    ahead(5 * 60_000);
    assert.equal((await settle('accepted'))[0].id, lost);
    assert.equal((await team[1].job(lost)).data.result.verdict, 'accepted');
  });

  it('runs public tests only and never scores them', async () => {
    const before = JSON.stringify(team[2].state.scores.teams);
    const { data } = await team[2].call('/api/runs', { id: randomUUID(), challengeId: 'CASE-2', phase: 'phase-one', language: 'python', code: 'x', declaration });
    const { data: { jobs: [job] } } = await judge('claim', { count: 1 });
    assert.equal(job.mode, 'run'); assert.equal(job.tests.length, 1);
    await judge('complete', { id: job.id, lease: job.lease, result: { mode: 'public', verdict: 'finished', tests: [], duration: 0, memory: 0 } });
    assert.equal((await team[2].job(data.id)).data.result.verdict, 'finished');
    await team[2].sync();
    assert.equal(team[2].state.scores.teams.find((entry) => entry.name === 'Team 2').points, JSON.parse(before).find((entry) => entry.name === 'Team 2').points);
  });

  it('refuses work while paused and freezes the clock', async () => {
    await admin.command('competition', 'transition', 'pause');
    assert.equal((await team[2].submit('CASE-2')).data.error.code, 'PAUSED');
    await admin.sync();
    const left = admin.state.context.phaseOneClock.remainingMs;
    ahead(3 * 60 * 60_000);
    await admin.command('competition', 'transition', 'resume');
    assert.ok(Math.abs(admin.state.context.phaseOneClock.endsAt - Date.now() - left) < 1000);
  });

  it('frees a silent account, and disconnects a team on demand', async () => {
    const other = client();
    assert.equal((await other.login('Team 3', teamPassword)).status, 200, 'the old browser was silent for hours');
    assert.equal((await team[3].call('/api/sync')).status, 401);
    await admin.command('teams', 'terminate', 'TM-0003');
    assert.equal((await other.call('/api/sync')).status, 401);
    await admin.command('teams', 'setEnabled', 'TM-0003', false);
    assert.equal((await other.login('Team 3', teamPassword)).data.error.code, 'FORBIDDEN');
    await admin.command('teams', 'resetCredential', 'TM-0003', 'a-new-password');
    await admin.command('teams', 'setEnabled', 'TM-0003', true);
    assert.equal((await other.login('Team 3', teamPassword)).status, 401);
    assert.equal((await other.login('Team 3', 'a-new-password')).status, 200);
  });

  it('ends the phase by itself at the deadline, still settling accepted work', async () => {
    assert.equal((await team[2].submit('CASE-2')).status, 202);
    ahead(2 * 60 * 60_000);
    const late = client();
    await late.login('Team 1', teamPassword);
    assert.equal((await late.sync()).role, 'TEAM');
    assert.equal(late.state.context.phase, 'phase-one-ended');
    assert.equal((await late.submit('CASE-2')).data.error.code, 'SUBMISSION_CLOSED');
    await assert.rejects(admin.command('competition', 'confirmPhaseOneRankings', {}), /pending/);
    await settle('accepted');
    await admin.command('competition', 'confirmPhaseOneRankings', {});
    assert.equal(admin.state.scores.confirmedPhaseOneRankings.length, 3);
  });

  it('keeps everything after a restart and erases progress on reset', async () => {
    const second = await serve(database);
    const { epoch } = await admin.sync();
    await admin.command('competition', 'resetCompetition');
    const after = await admin.sync();
    assert.equal(after.epoch, epoch + 1);
    assert.equal(admin.state.context.phase, 'preparation');
    assert.equal(admin.state.scores.submissions.length, 0);
    assert.equal(admin.state.challenges.length, 4);
    assert.equal((await database.query('select count(*)::int as n from c_ode.sources')).rows[0].n, 0);
    second.stop();
  });
});
