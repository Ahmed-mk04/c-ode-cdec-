import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { createCompetitionMock } from '../../frontend/src/features/admin/competition/competitionMock.js';

const { chromium } = createRequire(import.meta.url)('playwright-core');

test('shared Phase One expiry synchronizes across ADMIN and TEAM without confirmation', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const store = new Map();
  const storage = { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) };
  const control = createCompetitionMock({ teams: [{ id: 'TM-0001', name: 'Alpha' }], storage });
  control.setPhaseOneDuration(0, 1);
  control.transition('startPhaseOne');
  const context = await browser.newContext();
  await context.addInitScript((seeded) => {
    if (!localStorage.getItem('code-competition-context-v1')) {
      for (const [key, value] of Object.entries(seeded)) localStorage.setItem(key, value);
    }
  }, Object.fromEntries(store));
  const admin = await context.newPage();
  const team = await context.newPage();
  await Promise.all([
    admin.goto('http://localhost:3014/settings?role=admin'),
    team.goto('http://localhost:3014/arena?team=TM-0001'),
  ]);
  await admin.getByRole('button', { name: 'Pause', exact: true }).click();
  await admin.getByRole('button', { name: 'Confirm mock action' }).click();
  const paused = await admin.evaluate(() => JSON.parse(localStorage.getItem('code-competition-context-v1')).phaseOneClock.remainingMs);
  await admin.reload();
  assert.equal(await admin.evaluate(() => JSON.parse(localStorage.getItem('code-competition-context-v1')).phaseOneClock.remainingMs), paused);
  await admin.getByRole('button', { name: 'Resume', exact: true }).click();
  await admin.getByRole('button', { name: 'Confirm mock action' }).click();
  // Shorten the isolated browser fixture's already-started minute; no UI or
  // production duration rule is changed.
  await admin.evaluate(() => {
    const key = 'code-competition-context-v1';
    const state = JSON.parse(localStorage.getItem(key));
    state.phaseOneClock.endsAt = Date.now() + 2500;
    localStorage.setItem(key, JSON.stringify(state));
  });
  await admin.reload();
  await admin.waitForFunction(() => JSON.parse(localStorage.getItem('code-competition-context-v1')).phase === 'phase-one-ended', null, { timeout: 7000 });
  await team.waitForFunction(() => JSON.parse(localStorage.getItem('code-competition-context-v1')).phase === 'phase-one-ended', null, { timeout: 7000 });
  assert.equal(await admin.getByRole('button', { name: 'Confirm Phase One rankings' }).count(), 1);
  assert.equal(await team.getByText(/Phase One.*ended|Phase One Results/i).count() > 0, true);
  assert.equal(await admin.evaluate(() => JSON.parse(localStorage.getItem('code-competition-scores-v1') || '{}').confirmedPhaseOneRankings ?? null), null);
  await admin.getByRole('button', { name: 'Confirm Phase One rankings' }).click();
  await admin.getByRole('button', { name: 'Confirm mock action' }).click();
  await admin.waitForFunction(() => JSON.parse(localStorage.getItem('code-competition-scores-v1') || '{}').confirmedPhaseOneRankings?.length > 0);
  await admin.getByRole('button', { name: 'Reset Competition' }).click();
  await admin.getByRole('button', { name: 'Reset competition' }).last().click();
  await admin.waitForFunction(() => JSON.parse(localStorage.getItem('code-competition-context-v1')).phase === 'preparation');
  t.diagnostic(JSON.stringify({ admin: admin.url(), team: team.url(), paused }));
});
