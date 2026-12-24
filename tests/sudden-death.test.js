import test from 'node:test';
import assert from 'node:assert/strict';
import { createCompetitionMock } from '../frontend/src/features/admin/competition/competitionMock.js';
import { lockSharedScores } from '../frontend/src/features/admin/competition/lockSharedScores.js';
import { createTournamentSchedule } from '../frontend/src/features/admin/tournament/tournamentSchedule.js';
import { teams as previewTeams } from '../frontend/src/features/bracket/previewData.js';
import { SUDDEN_DEATH_SCORING } from '../frontend/src/features/admin/tournament/suddenDeath.js';
import { buildSharedArenaWaves } from '../frontend/src/features/arena-editor/sharedArenaData.js';
import { buildMatchScoreboard } from '../frontend/src/features/arena-editor/matchScoreboard.js';
import { emptyChallenge, createChallengeAdapter, parseImport } from '../frontend/src/features/admin/challenges/challengeModel.js';
import { claimTeamResult, playTeamResult } from '../frontend/src/features/waiting-room/teamMatchResult.js';
const teams = previewTeams.map((team) => ({ ...team, id: `TEST-${team.id}` }));

async function fixture({ tiedScores = false } = {}) {
  let now = 100000;
  let tail = Promise.resolve();
  let failTournament = false;
  const data = new Map();
  const storage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => {
    if (failTournament && key === 'code-tournament-preview-v1') throw new Error('Injected tournament write failure');
    data.set(key, value);
  } };
  const locks = { request: (_key, fn) => { const next = tail.then(fn); tail = next.catch(() => {}); return next; } };
  const challenges = ['SD1', 'SD2'].map((id) => ({ id, phase: 'sudden-death', status: 'published' }));
  let schedule;
  let control;
  const reload = () => {
    schedule = createTournamentSchedule({ storage, now: () => now,
      hasPendingStage: (index) => control.snapshot().pendingSubmissions.some((entry) => entry.stageIndex === index) });
    control = createCompetitionMock({ teams, storage, now: () => now, tournament: schedule, getChallenges: () => challenges });
    control = lockSharedScores(control, { locks, refreshRoster: () => {}, refreshTournament: () => schedule.refresh(), stageSchedule: schedule, now: () => now });
  };
  reload();
  schedule.seed(teams);
  control.transition('startPhaseOne'); control.transition('endPhaseOne'); control.transition('beginKnockout');
  schedule.startStage(0, { countdownSeconds: 0, durationSeconds: 60, challengeIds: ['C'] }, [{ id: 'C', status: 'published' }]);
  if (tiedScores) {
    const match = schedule.snapshot().bracket.upper[0].matches[0];
    for (const [i, team] of [match.home.team, match.away.team].entries()) {
      const request = { id: `regular-${i}`, teamId: team.id, phase: 'knockout', challengeId: 'C', matchId: 'W1' };
      await control.acceptSubmission(request);
      await control.finishSubmission(request.id, { ...request, verdict: 'accepted',
        scoring: { initialPoints: 100, minimumPoints: 10, decayInterval: 30, decayAmount: 10, wrongPenalty: 5 } });
    }
  }
  await control.endTournamentStage(true);
  const match = (id) => [...schedule.snapshot().bracket.upper, ...schedule.snapshot().bracket.lower]
    .flatMap((round) => round.matches).find((item) => item.id === id);
  const request = (id, matchId, side = 'home') => ({
    id, teamId: match(matchId)[side].team.id, phase: 'sudden-death',
    challengeId: schedule.snapshot().sessions.at(-1).suddenDeaths.at(-1).challengeId,
    attemptId: schedule.snapshot().sessions.at(-1).suddenDeaths.at(-1).id,
    matchId, code: 'judge fixture', language: 'python',
  });
  return { get schedule() { return schedule; }, get control() { return control; },
    request, match, reload, setNow: (value) => { now = value; }, getNow: () => now,
    fail: (value) => { failTournament = value; } };
}
const verdict = (request, value = 'accepted') => ({ ...request, verdict: value, scoring: SUDDEN_DEATH_SCORING });

test('Sudden Death starts all ties, honors acceptance order and resolves other matches independently without points', async () => {
  const f = await fixture();
  assert.equal(f.schedule.snapshot().suddenDeathDurationMinutes, 5);
  await f.control.startSuddenDeath('SD1');
  const attempt = f.schedule.snapshot().sessions[0].suddenDeaths[0];
  assert.equal(attempt.matchIds.length, 8);
  assert.equal(attempt.endsAt - attempt.matchStart, 300000);
  const first = f.request('first', 'W1');
  const second = f.request('second', 'W1', 'away');
  const independent = f.request('independent', 'W2');
  await f.control.acceptSubmission(first);
  await f.control.acceptSubmission(second);
  await f.control.acceptSubmission(independent);
  await f.control.finishSubmission(second.id, verdict(second));
  assert.equal(f.schedule.snapshot().results.W1, undefined);
  await f.control.finishSubmission(independent.id, verdict(independent));
  assert.deepEqual(f.schedule.snapshot().results.W2, [0, 0]);
  await f.control.finishSubmission(first.id, verdict(first));
  const snapshot = f.schedule.snapshot();
  assert.equal(snapshot.suddenDeathWinners.W1.winnerId, first.teamId);
  assert.equal(snapshot.bracket.upper[1].matches[0].home.team.id, first.teamId);
  assert.deepEqual(snapshot.results.W1, [0, 0]);
  assert.equal(snapshot.sessions[0].matchOutcomes.W1.status, 'FINALIZED');
  assert.equal(snapshot.confirmedAt.W1, f.getNow());
  for (const teamId of [first.teamId, second.teamId]) {
    const event = await claimTeamResult({
      teamId, locks: { request: async (_key, fn) => fn() },
      storage: { getItem: () => null, setItem: () => {} },
      snapshot: () => ({ team: { id: teamId, account: 'Enabled' }, competition: f.control.snapshot(), tournament: snapshot }),
    });
    assert.equal(event.match.id, 'W1');
    assert.equal(event.match.qualified.id, first.teamId);
    assert.equal(event.transferred, true);
    assert.equal(event.eliminated, false);
  }
  assert.equal(f.control.snapshot().transactions.length, 0);
  assert.ok(f.control.snapshot().teams.every((team) => team.points === 0 && team.penalties === 0 && team.solved === 0));
  assert.deepEqual(f.control.snapshot().firstAccepted, {});
  await f.control.finishSubmission(first.id, verdict(first));
  assert.deepEqual(f.schedule.snapshot(), snapshot);
  await assert.rejects(f.control.acceptSubmission(f.request('late', 'W1')), /closed/);
  assert.throws(() => f.schedule.startStage(1, {}, []), /previous stage/);
});

test('timeout settles pending first, leaves unsolved ties, and requires a different challenge', async () => {
  const f = await fixture();
  await f.control.startSuddenDeath('SD1');
  const request = f.request('pending', 'W1');
  await f.control.acceptSubmission(request);
  f.setNow(500000);
  await f.control.resumeSuddenDeathBarrier();
  await assert.rejects(f.control.startSuddenDeath('SD2'), /Settle|previous/);
  await assert.rejects(f.control.acceptSubmission(f.request('expired', 'W2')), /closed/);
  await f.control.finishSubmission(request.id, verdict(request, 'wrong-answer'));
  assert.equal(f.schedule.snapshot().sessions[0].suddenDeaths[0].status, 'ended');
  assert.deepEqual(f.schedule.snapshot().results, {});
  await assert.rejects(f.control.startSuddenDeath('SD1'), /different/);
  await f.control.startSuddenDeath('SD2');
  assert.equal(f.schedule.snapshot().sessions[0].suddenDeaths[1].challengeId, 'SD2');
});

test('pending Accepted survives expiry, persisted failure and reload without duplicate progression', async () => {
  const f = await fixture();
  await f.control.startSuddenDeath('SD1');
  const request = f.request('durable', 'W1');
  await f.control.acceptSubmission(request);
  f.setNow(500000);
  f.fail(true);
  await assert.rejects(f.control.finishSubmission(request.id, verdict(request)), /Injected/);
  f.fail(false);
  f.reload();
  await f.control.resumeSuddenDeathBarrier();
  const before = f.schedule.snapshot();
  assert.equal(before.suddenDeathWinners.W1.winnerId, request.teamId);
  assert.equal(f.control.snapshot().submissions.length, 1);
  assert.deepEqual(before.results.W1, [0, 0]);
  await f.control.resumeSuddenDeathBarrier();
  assert.deepEqual(f.schedule.snapshot(), before);
});

test('pause/resume and participant/challenge restrictions survive refresh with scoreboard identity', async () => {
  const f = await fixture();
  await f.control.startSuddenDeath('SD1');
  const request = f.request('paused', 'W1');
  await assert.rejects(f.control.acceptSubmission({ ...request, teamId: f.match('W2').home.team.id }), /closed/);
  await assert.rejects(f.control.acceptSubmission({ ...request, challengeId: 'SD2' }), /closed/);
  await assert.rejects(f.control.acceptSubmission({ ...request, attemptId: 'invalid' }), /closed/);
  await f.control.pauseSuddenDeath();
  f.setNow(900000);
  f.reload();
  await assert.rejects(f.control.acceptSubmission(request), /closed/);
  const scoreboard = buildMatchScoreboard({
    team: f.match('W1').home.team, competition: f.control.snapshot(), tournament: f.schedule.snapshot(),
    now: f.getNow(), scores: (id) => f.control.matchScores(id),
  });
  assert.equal(scoreboard.suddenDeath, true);
  assert.equal(scoreboard.teamScore, 0);
  await f.control.resumeSuddenDeath();
  assert.equal(f.schedule.snapshot().sessions[0].suddenDeaths[0].endsAt, 1200000);
  await f.control.acceptSubmission(request);
});

test('Sudden Death uses existing challenge editor/import normalization and participant-only projections', async () => {
  const challenge = { ...emptyChallenge(), id: 'SD1', title: 'Sudden', phase: 'sudden-death',
    statement: 'Return value.', constraints: 'Integer', examples: [{ input: '1', output: '1', explanation: 'Return it.' }],
    function: { name: 'solve', parameters: [{ name: 'value', type: 'integer' }], returnType: 'integer' },
    reference: { language: 'python', solution: 'def solve(value): return value' },
    publicTests: [{ args: [1], expected: 1 }], hiddenTests: [{ args: [2], expected: 2 }] };
  const parsed = parseImport(JSON.stringify({ version: 1, challenges: [challenge] }));
  assert.deepEqual(parsed[0].errors, []);
  const adapter = createChallengeAdapter({ getWaves: () => [] });
  adapter.importChallenges([parsed[0].challenge], 'published');
  assert.deepEqual(adapter.get('SD1').scoring, SUDDEN_DEATH_SCORING);
  assert.equal(adapter.publicList()[0].hiddenTests, undefined);
  const f = await fixture();
  await f.control.startSuddenDeath('SD1');
  const records = adapter.publicList();
  const waves = (teamId) => buildSharedArenaWaves({ records, competition: f.control.snapshot(), tournament: f.schedule.snapshot(), teamId, teamEnabled: true });
  const participating = waves(f.match('W1').home.team.id).flatMap((wave) => wave.cases);
  assert.equal(participating.length, 1);
  assert.equal(participating[0].phase, 'sudden-death');
  assert.equal(participating[0].initialPoints, 0);
  assert.equal(waves('unassigned').flatMap((wave) => wave.cases).length, 0);
});

test('nonzero original tied scores survive Sudden Death and all ties must finish before the next stage', async () => {
  const f = await fixture({ tiedScores: true });
  const totals = f.control.snapshot().teams.map(({ id, points }) => [id, points]);
  const transactions = f.control.snapshot().transactions;
  await f.control.startSuddenDeath('SD1');
  const first = f.request('wrong-first', 'W1');
  const second = f.request('accepted-second', 'W1', 'away');
  await f.control.acceptSubmission(first);
  await f.control.acceptSubmission(second);
  await f.control.finishSubmission(second.id, verdict(second));
  assert.equal(f.schedule.snapshot().results.W1, undefined);
  await f.control.finishSubmission(first.id, verdict(first, 'wrong-answer'));
  assert.deepEqual(f.schedule.snapshot().results.W1, [100, 100]);
  assert.deepEqual(f.control.matchScores('W1'), [100, 100]);
  assert.equal(f.schedule.snapshot().suddenDeathWinners.W1.winnerId, second.teamId);
  for (let i = 2; i <= 8; i += 1) {
    const request = f.request(`winner-${i}`, `W${i}`);
    await f.control.acceptSubmission(request);
    await f.control.finishSubmission(request.id, verdict(request));
  }
  assert.equal(f.schedule.snapshot().sessions[0].suddenDeaths[0].status, 'ended');
  assert.deepEqual(f.control.snapshot().teams.map(({ id, points }) => [id, points]), totals);
  assert.deepEqual(f.control.snapshot().transactions, transactions);
  f.schedule.startStage(1, { countdownSeconds: 0, durationSeconds: 60, challengeIds: ['NEXT'] }, [{ id: 'NEXT', status: 'published' }]);
  assert.equal(f.schedule.snapshot().sessions.length, 2);
  f.reload();
  assert.equal(f.schedule.snapshot().bracket.upper[1].matches[0].home.team.id, second.teamId);
});

test('official Arena request path recovers frozen judge inputs and commits the simulated verdict', async () => {
  const f = await fixture();
  await f.control.startSuddenDeath('SD1');
  const request = { ...f.request('arena-submit', 'W1'), code: 'def solve(value):\n    return value' };
  const result = await f.control.submitOfficial(request, (entry) => ({
    ...entry, context: { scoring: SUDDEN_DEATH_SCORING,
      problem: { publicTests: [{ input: '[1]', output: '1' }] },
      teamName: 'Test team', challengeTitle: 'Dedicated test', stage: 'Sudden Death' },
  }));
  assert.equal(result.verdict, 'accepted');
  assert.equal(result.simulated, true);
  assert.equal(result.amount, 0);
  assert.equal(f.schedule.snapshot().suddenDeathWinners.W1.winnerId, request.teamId);
  assert.equal(f.control.snapshot().pendingSubmissions.length, 0);
});

test('Sudden Death commit immediately delivers participant cinematics before timeout and persists completed playback', async () => {
  const f = await fixture();
  await f.control.startSuddenDeath('SD1');
  const request = f.request('cinematic-winner', 'W1', 'away');
  const participants = [f.match('W1').home.team.id, request.teamId];
  const viewers = [...participants, f.match('W2').home.team.id];
  const seen = new Map();
  const events = [];
  const tasks = [];
  const storage = { getItem: (key) => seen.get(key), setItem: (key, value) => seen.set(key, value) };
  const play = (teamId) => playTeamResult({
    teamId, locks: { request: async (_key, _options, task) => task({}) }, storage,
    snapshot: () => ({ team: { id: teamId, account: 'Enabled' },
      competition: f.control.snapshot(), tournament: f.schedule.snapshot() }),
    start: (event, finish) => { events.push({ teamId, event }); finish(true); },
  });
  await f.control.acceptSubmission(request);
  const unsubscribe = f.schedule.subscribe(() => {
    if (f.schedule.snapshot().suddenDeathWinners.W1) {
      for (const id of viewers) tasks.push(play(id));
    }
  });
  await f.control.finishSubmission(request.id, verdict(request));
  unsubscribe();
  await Promise.all(tasks);
  assert.equal(f.schedule.snapshot().sessions[0].suddenDeaths[0].status, 'running');
  assert.ok(f.getNow() < f.schedule.snapshot().sessions[0].suddenDeaths[0].endsAt);
  assert.deepEqual(events.map(({ teamId }) => teamId), participants);
  for (const { event } of events) {
    assert.equal(event.match.qualified.id, request.teamId);
    assert.equal(event.match.loser.id, participants[0]);
    assert.equal(event.transferred, true);
    assert.equal(event.eliminated, false);
    assert.equal(seen.get(event.key), 'COMPLETED');
  }
  f.reload();
  for (const id of viewers) await play(id);
  assert.equal(events.length, 2);
});

test('current lower-bracket Sudden Death presentation precedes older unseen results and retains elimination', async () => {
  const f = await fixture();
  await f.control.startSuddenDeath('SD1');
  for (let i = 1; i <= 8; i += 1) {
    const request = f.request(`upper-${i}`, `W${i}`);
    await f.control.acceptSubmission(request);
    await f.control.finishSubmission(request.id, verdict(request));
  }
  f.schedule.startStage(1, { countdownSeconds: 0, durationSeconds: 60, challengeIds: ['NEXT'] }, [{ id: 'NEXT', status: 'published' }]);
  await f.control.endTournamentStage(true);
  await f.control.startSuddenDeath('SD2');
  const request = f.request('lower-winner', 'L1', 'away');
  await f.control.acceptSubmission(request);
  await f.control.finishSubmission(request.id, verdict(request));
  for (const teamId of [request.teamId, f.match('L1').home.team.id]) {
    let shown;
    await playTeamResult({
      teamId, locks: { request: async (_key, _options, task) => task({}) },
      storage: { getItem: () => null, setItem: () => {} },
      snapshot: () => ({ team: { id: teamId, account: 'Enabled' }, competition: f.control.snapshot(), tournament: f.schedule.snapshot() }),
      start: (event, finish) => { shown = event; finish(true); },
    });
    assert.equal(shown.match.id, 'L1');
    assert.equal(shown.match.qualified.id, request.teamId);
    assert.equal(shown.transferred, false);
    assert.equal(shown.eliminated, true);
  }
});
