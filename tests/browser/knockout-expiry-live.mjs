// Isolated Chrome development regression; see tests/browser/README.md.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { createTournamentSchedule } from '../../frontend/src/features/admin/tournament/tournamentSchedule.js';
import { emptyChallenge } from '../../frontend/src/features/admin/challenges/challengeModel.js';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const roster = Array.from({ length: 16 }, (_, index) => ({
  id: `TM-${String(index + 1).padStart(4, '0')}`, name: `Team ${index + 1}`,
  emblem: '/images/battle-intro/shadow-crest.svg',
}));

test('shared stage expiry, pending settlement and result presentation use existing ADMIN actions', async (t) => {
  const schedule = createTournamentSchedule();
  schedule.seed(roster);
  schedule.configureStage(0, { durationMinutes: 1 });
  const seeded = schedule.snapshot();
  const challenge = { ...emptyChallenge(), id: 'SIM-KO-01', title: 'Stage case', status: 'published', phase: 'knockout', tournamentStage: 0,
    function: { name: 'solve', parameters: [{ name: 'n', type: 'integer' }], returnType: 'integer' } };
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const context = await browser.newContext();
  await context.addInitScript(({ seeded, challenge }) => {
    if (localStorage.getItem('code-tournament-preview-v1')) return;
    const { teams, results, confirmedAt, sessions, configs, ceremony } = seeded;
    localStorage.setItem('code-tournament-preview-v1', JSON.stringify({ teams, results, confirmedAt, sessions, configs, ceremony }));
    localStorage.setItem('code-competition-context-v1', JSON.stringify({ phase: 'knockout', waves: [], participantMusicMuted: false }));
    localStorage.setItem('code-challenge-public-preview-v1', JSON.stringify([challenge]));
    localStorage.setItem('code-challenge-admin-session-v1', JSON.stringify([challenge]));
  }, { seeded, challenge });
  const admin = await context.newPage();
  const match = seeded.bracket.upper[0].matches[0];
  const other = seeded.bracket.upper[0].matches[1];
  const first = await context.newPage();
  const second = await context.newPage();
  const simultaneous = await context.newPage();
  await Promise.all([
    admin.goto('http://localhost:3014/settings?role=admin'),
    first.goto(`http://localhost:3014/?team=${match.home.team.id}`),
    second.goto(`http://localhost:3014/rules?team=${match.away.team.id}`),
    simultaneous.goto(`http://localhost:3014/team?team=${other.home.team.id}`),
  ]);
  await admin.getByRole('button', { name: 'Start Stage 1' }).click();
  await admin.getByRole('button', { name: 'Confirm mock action' }).click();
  const stage = await first.evaluate(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')).sessions[0]);
  assert.equal(stage.matchStart, stage.countdownStartedAt + 10_000);
  assert.equal(stage.endsAt, stage.matchStart + 60_000);
  await first.locator(`[data-presentation="intro"][data-team-match="${match.id}"]`).waitFor();
  await second.locator(`[data-presentation="intro"][data-team-match="${match.id}"]`).waitFor();
  await simultaneous.locator(`[data-presentation="intro"][data-team-match="${other.id}"]`).waitFor();
  assert.equal(await simultaneous.evaluate(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')).sessions[0].matchStart), stage.matchStart);
  await first.locator('[data-presentation="intro"]').waitFor({ state: 'detached', timeout: 16000 });
  await admin.getByRole('button', { name: 'Pause', exact: true }).click();
  await admin.getByRole('button', { name: 'Confirm mock action' }).click();
  const paused = await admin.evaluate(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')).sessions[0].remainingMs);
  await admin.reload();
  assert.equal(await admin.evaluate(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')).sessions[0].remainingMs), paused);
  await admin.getByRole('button', { name: 'Resume', exact: true }).click();
  await admin.getByRole('button', { name: 'Confirm mock action' }).click();
  await admin.evaluate(async ({ matchId, teamId }) => {
    const { competitionAdapter } = await import('/src/features/admin/sharedMock.js');
    await competitionAdapter.acceptSubmission({ id: 'stage-pending', teamId, challengeId: 'SIM-KO-01', phase: 'knockout', matchId });
  }, { matchId: match.id, teamId: match.home.team.id });
  // Accelerate only this isolated fixture's already-started minute.
  await admin.evaluate(() => {
    const key = 'code-tournament-preview-v1';
    const state = JSON.parse(localStorage.getItem(key));
    state.sessions[0].endsAt = Date.now() + 3000;
    localStorage.setItem(key, JSON.stringify(state));
  });
  await admin.reload();
  await first.goto(`http://localhost:3014/arena?team=${match.home.team.id}`);
  await first.waitForFunction(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')).sessions[0].status === 'ended', null, { timeout: 7000 });
  const ended = await admin.evaluate(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')).sessions[0]);
  assert.equal(ended.status, 'ended');
  assert.equal(await first.getByRole('button', { name: 'Submit', exact: true }).count(), 0);
  assert.equal(await first.evaluate(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')).sessions[0].endsAt), ended.endsAt);
  assert.equal(await simultaneous.evaluate(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')).sessions[0].endsAt), ended.endsAt);
  await admin.goto('http://localhost:3014/brackets?role=admin');
  await admin.getByRole('button', { name: new RegExp(`^Match ${match.id},`) }).click();
  assert.equal(await admin.getByRole('button', { name: 'Confirm Results' }).count(), 0);
  const settling = await admin.evaluate(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')));
  assert.equal(settling.sessions[0].lifecycle, 'SETTLING');
  assert.equal(settling.results[match.id], undefined);
  await admin.evaluate(async ({ matchId, teamId, scoring }) => {
    const { competitionAdapter } = await import('/src/features/admin/sharedMock.js');
    await competitionAdapter.finishSubmission('stage-pending', {
      teamId, challengeId: 'SIM-KO-01', phase: 'knockout', matchId, verdict: 'accepted', scoring,
    });
  }, { matchId: match.id, teamId: match.home.team.id, scoring: challenge.scoring });
  assert.equal(await admin.evaluate(() => JSON.parse(localStorage.getItem('code-competition-scores-v1')).submissions.length), 1);
  await admin.getByText('Official match score: 100 – 0').waitFor();
  const committed = await admin.evaluate(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')));
  assert.equal(committed.sessions[0].lifecycle, 'COMPLETED');
  assert.deepEqual(committed.results[match.id], [100, 0]);
  await second.locator(`[data-presentation="result"][data-team-match="${match.id}"]`).waitFor({ timeout: 5000 });
  assert.equal(await simultaneous.locator('[data-presentation="result"]').count(), 0);
  await admin.goto('http://localhost:3014/settings?role=admin');
  assert.equal(await admin.getByRole('button', { name: 'Start Stage 2' }).isDisabled(), true);
  t.diagnostic(JSON.stringify({ match: match.id, simultaneous: other.id, stage: ended }));
  await admin.getByRole('button', { name: 'Reset Competition' }).click();
  await admin.getByRole('button', { name: 'Reset competition' }).last().click();
  await admin.waitForFunction(() => JSON.parse(localStorage.getItem('code-competition-context-v1')).phase === 'preparation');
});

test('existing confirmed End Stage action closes a running stage early', async (t) => {
  const schedule = createTournamentSchedule({ now: () => Date.now() - 12_000 });
  schedule.seed(roster);
  schedule.configureStage(0, { durationMinutes: 1 });
  schedule.startStage(0, { countdownSeconds: 10, durationSeconds: 60, challengeIds: ['SIM-KO-01'] },
    [{ id: 'SIM-KO-01', status: 'published' }]);
  const seeded = schedule.snapshot();
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const context = await browser.newContext();
  await context.addInitScript(({ seeded }) => {
    const { teams, results, confirmedAt, sessions, configs, ceremony } = seeded;
    if (localStorage.getItem('code-tournament-preview-v1')) return;
    localStorage.setItem('code-tournament-preview-v1', JSON.stringify({ teams, results, confirmedAt, sessions, configs, ceremony }));
    localStorage.setItem('code-competition-context-v1', JSON.stringify({ phase: 'knockout', waves: [] }));
  }, { seeded });
  const admin = await context.newPage();
  await admin.goto('http://localhost:3014/settings?role=admin');
  await admin.getByRole('button', { name: 'End Stage' }).click();
  await admin.getByRole('button', { name: 'Confirm mock action' }).click();
  await admin.waitForFunction(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')).sessions[0].status === 'ended');
  const ended = await admin.evaluate(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')).sessions[0]);
  assert.ok(ended.endsAt < seeded.sessions[0].endsAt);
  assert.deepEqual(await admin.evaluate(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')).results), {});
  t.diagnostic(JSON.stringify({ manualEnd: ended.endsAt }));
});
