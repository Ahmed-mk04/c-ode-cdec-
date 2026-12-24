// Isolated Chrome check: Vite on localhost:3014 (fresh server) and project playwright-core.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { createCompetitionMock } from '../../frontend/src/features/admin/competition/competitionMock.js';

const { chromium } = createRequire(import.meta.url)('playwright-core');

test('ADMIN confirms Phase One; PROJECTOR shows only the frozen official leader and reset clears it', async (t) => {
  const values = new Map();
  const storage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  const teams = [{ id: 'TM-0001', name: 'Cipher Works' }, { id: 'TM-0002', name: 'Shadow' }];
  const control = createCompetitionMock({ teams, storage });
  control.transition('startPhaseOne');
  control.adjust('TM-0001', 200, 'Phase One case');
  control.adjust('TM-0002', 750, 'Phase One case');
  const seeded = Object.fromEntries(values);
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const context = await browser.newContext();
  await context.addInitScript((initial) => {
    if (localStorage.getItem('code-competition-context-v1')) return;
    for (const [key, value] of Object.entries(initial)) localStorage.setItem(key, value);
  }, seeded);
  const admin = await context.newPage();
  const projector = await context.newPage();
  const team = await context.newPage();
  await Promise.all([
    admin.goto('http://localhost:3014/settings?role=admin'),
    projector.goto('http://localhost:3014/projector/login'),
    team.goto('http://localhost:3014/team?team=TM-0001'),
  ]);
  await projector.getByLabel('Account').fill('PROJECTOR');
  await projector.getByLabel('Password').fill('PROJECTOR-DEMO');
  await projector.getByRole('button', { name: 'Enter projector workspace' }).click();
  await projector.getByRole('link', { name: 'Phase One Leader' }).click();
  await projector.getByText('Waiting for confirmed Phase One rankings.').waitFor();
  assert.equal(await team.locator('.plr-root').count(), 0);
  await admin.getByRole('button', { name: 'End Phase One' }).click();
  await admin.getByRole('button', { name: 'Confirm mock action' }).click();
  await projector.getByText('Waiting for confirmed Phase One rankings.').waitFor();
  await admin.getByRole('button', { name: 'Confirm Phase One rankings' }).click();
  await admin.getByRole('button', { name: 'Confirm mock action' }).click();
  await admin.waitForFunction(() => JSON.parse(localStorage.getItem('code-competition-scores-v1') || '{}').confirmedPhaseOneRankings?.length > 0);
  const confirmed = await admin.evaluate(() => JSON.parse(localStorage.getItem('code-competition-scores-v1')).confirmedPhaseOneRankings);
  const first = confirmed.find((entry) => entry.rank === 1);
  assert.equal(first.teamId, 'TM-0002');
  await projector.getByRole('region', { name: /PHASE ONE ranking leader: Shadow/i }).waitFor();
  const dossier = projector.getByRole('article', { name: 'Shadow leader dossier' });
  assert.match(await dossier.innerText(), /#01/);
  assert.match(await dossier.innerText(), /750/);
  assert.equal(await dossier.locator('img').getAttribute('src'), '/images/battle-intro/shadow-crest.svg');
  assert.equal(await projector.getByRole('button', { name: 'Mute sound' }).count(), 1);
  assert.equal(await team.locator('.plr-root').count(), 0);
  t.diagnostic(JSON.stringify({ projector: projector.url(), leader: first, team: team.url() }));
  await admin.getByRole('button', { name: 'Reset Competition' }).click();
  await admin.getByRole('button', { name: 'Reset competition' }).last().click();
  await projector.getByText('Waiting for confirmed Phase One rankings.').waitFor({ timeout: 5000 });
  assert.equal(await projector.locator('.plr-root').count(), 0);
  await projector.reload();
  await projector.getByText('Waiting for confirmed Phase One rankings.').waitFor();
  await projector.goto('http://localhost:3014/projector/phase-one-leader?demo=1');
  await projector.getByText('Open the official projector page for confirmed Phase One rankings.').waitFor();
});
