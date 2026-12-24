import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright-core');

test('manual stage closure persists a result and a tie for ADMIN and TEAM', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const context = await browser.newContext();
  const admin = await context.newPage();
  const team = await context.newPage();
  const opponent = await context.newPage();
  const unrelated = await context.newPage();
  await admin.goto('http://localhost:3014/settings?role=admin');
  const match = await admin.evaluate(async () => {
    const { competitionAdapter: c, tournamentAdapter: t, teamsAdapter: r } = await import('/src/features/admin/sharedMock.js');
    t.seed(r.list());
    c.transition('startPhaseOne'); c.transition('endPhaseOne'); c.transition('beginKnockout');
    t.startStage(0, { countdownSeconds: 0, durationSeconds: 120, challengeIds: ['C'] }, [{ id: 'C', status: 'published' }]);
    const first = t.snapshot().bracket.upper[0].matches[0];
    await c.adjustMatch(first.id, first.home.team.id, 10, 'Test match');
    const second = t.snapshot().bracket.upper[0].matches[1];
    await c.adjustMatch(second.id, second.home.team.id, 4, 'Second match');
    return { first, second };
  });
  const { first, second } = match;
  await team.goto(`http://localhost:3014/brackets?team=${first.home.team.id}`);
  await opponent.goto(`http://localhost:3014/rules?team=${first.away.team.id}`);
  await unrelated.goto('http://localhost:3014/leaderboard?team=TM-0002');
  await admin.reload();
  await admin.getByRole('button', { name: 'End Stage', exact: true }).click();
  await admin.getByRole('button', { name: 'Confirm mock action' }).click();
  await admin.waitForFunction(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')).sessions[0].lifecycle === 'COMPLETED');
  await team.locator('[data-presentation="result"][data-team-match="W1"]').waitFor();
  await opponent.locator('[data-presentation="result"][data-team-match="W1"]').waitFor();
  assert.equal(await unrelated.locator('[data-presentation="result"]').count(), 0);
  assert.equal(await team.locator('[data-presentation="result"]').innerText().then(text => text.includes(first.home.team.name.toUpperCase())), true);
  assert.equal(await opponent.locator('[data-presentation="result"]').innerText().then(text => text.includes('TRANSFERRED')), true);
  await team.reload();
  await team.locator('[data-presentation="result"][data-team-match="W1"]').waitFor();
  await team.locator('[data-presentation="result"][data-team-match="W1"]').waitFor({ state: 'detached', timeout: 15000 });
  await admin.goto('http://localhost:3014/brackets?role=admin');
  const matchButton = admin.getByRole('button', { name: /^Match W1,/ });
  await matchButton.click();
  await admin.getByText('Official match score: 10 – 0').waitFor();
  await admin.getByText(new RegExp(`Winner: ${first.home.team.name}`)).waitFor();
  assert.equal(await admin.getByRole('button', { name: 'Confirm Results' }).count(), 0);
  await admin.reload();
  const result = await admin.evaluate(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')));
  assert.deepEqual(result.results.W1, [10, 0]);
  assert.equal(result.sessions[0].matchOutcomes.W3.status, 'TIE_BREAKER_REQUIRED');
  assert.equal(result.sessions.length, 1);
  await admin.getByRole('button', { name: /^Match W3,/ }).click();
  await admin.getByText('SUDDEN DEATH REQUIRED — no team advances until a valid Accepted submission resolves the tie.').waitFor();
  await team.reload();
  assert.equal(await team.locator('[data-presentation="result"]').count(), 0);
  await team.getByRole('button', { name: /^Match W1,/ }).click();
  await team.getByText('Official match score: 10 – 0').waitFor();
  await new Promise((resolve) => setTimeout(resolve, 11000));
  const [late1, late2] = await Promise.all([context.newPage(), context.newPage()]);
  await Promise.all([late1.goto(`http://localhost:3014/rules?team=${second.home.team.id}`),
    late2.goto(`http://localhost:3014/leaderboard?team=${second.home.team.id}`)]);
  await Promise.race([late1.locator('[data-presentation="result"][data-team-match="W2"]').waitFor(),
    late2.locator('[data-presentation="result"][data-team-match="W2"]').waitFor()]);
  assert.equal((await late1.locator('[data-presentation="result"]').count()) +
    (await late2.locator('[data-presentation="result"]').count()), 1);
});

test('deadline expiry commits without starting the next stage', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const context = await browser.newContext();
  const admin = await context.newPage();
  await admin.goto('http://localhost:3014/settings?role=admin');
  await admin.evaluate(async () => {
    const { competitionAdapter: c, tournamentAdapter: t, teamsAdapter: r } = await import('/src/features/admin/sharedMock.js');
    t.seed(r.list());
    c.transition('startPhaseOne'); c.transition('endPhaseOne'); c.transition('beginKnockout');
    t.startStage(0, { countdownSeconds: 0, durationSeconds: 3, challengeIds: ['C'] }, [{ id: 'C', status: 'published' }]);
    const match = t.snapshot().bracket.upper[0].matches[0];
    await c.adjustMatch(match.id, match.away.team.id, 5, 'Expiry test');
  });
  await admin.waitForFunction(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')).sessions[0].lifecycle === 'COMPLETED');
  const state = await admin.evaluate(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')));
  assert.deepEqual(state.results.W1, [0, 5]);
  assert.equal(state.sessions[0].matchOutcomes.W2.status, 'TIE_BREAKER_REQUIRED');
  assert.equal(state.sessions.length, 1);
});
