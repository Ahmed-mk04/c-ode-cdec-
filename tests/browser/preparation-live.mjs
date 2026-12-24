import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const { chromium } = createRequire(import.meta.url)('playwright-core');

test('Preparation permits TEAM login/waiting/navigation and only Start Phase One opens the shared clock', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const context = await browser.newContext();
  const admin = await context.newPage();
  const team = await context.newPage();
  await admin.goto('http://localhost:3014/settings?role=admin');
  const login = await context.newPage();
  await login.goto('http://localhost:3014/preview/login');
  await login.getByLabel('Team Name').fill('Cipher Works');
  await login.locator('#codelogin-password').fill('CIPHER-2900');
  await login.getByRole('button', { name: /log in|access|sign in/i }).click();
  await login.getByText('ACCESS GRANTED').waitFor();
  await team.goto('http://localhost:3014/waiting-room?team=TM-0001');
  await team.locator('.wr[data-state="PRE_COMPETITION"]').waitFor();
  assert.equal(await admin.getByRole('button', { name: 'Open Waiting Room' }).count(), 0);
  assert.equal(await admin.getByRole('button', { name: 'Play Opening' }).count(), 0);
  assert.equal(await team.evaluate(async () => (await import('/src/features/admin/sharedMock.js')).competitionAdapter.snapshot().phase), 'preparation');
  await team.goto('http://localhost:3014/arena?team=TM-0001');
  assert.equal(await team.getByRole('button', { name: 'Submit', exact: true }).count(), 0);
  await team.goto('http://localhost:3014/rules?team=TM-0001');
  await team.goto('http://localhost:3014/team?team=TM-0001');
  await admin.getByRole('button', { name: 'Start Phase One' }).click();
  await admin.getByRole('button', { name: 'Confirm mock action' }).click();
  await admin.waitForFunction(() => JSON.parse(localStorage.getItem('code-competition-context-v1')).phase === 'phase-one', null, { timeout: 5000 }).catch(async (error) => {
    t.diagnostic(await admin.locator('.cc-feedback--error').allInnerTexts());
    throw error;
  });
  const state = await team.evaluate(() => JSON.parse(localStorage.getItem('code-competition-context-v1')));
  assert.equal(state.phase, 'phase-one');
  assert.equal(state.waves.length, 0);
  assert.ok(state.phaseOneClock.endsAt > Date.now());
  await admin.getByRole('button', { name: 'Reset Competition' }).click();
  await admin.getByRole('button', { name: 'Reset competition' }).last().click();
  await team.waitForFunction(() => JSON.parse(localStorage.getItem('code-competition-context-v1')).phase === 'preparation');
  t.diagnostic(JSON.stringify({ admin: admin.url(), team: team.url() }));
});
