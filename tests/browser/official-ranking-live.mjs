import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { createMockTeamsAdapter } from '../../frontend/src/features/admin/teams/mockTeamsAdapter.js';
import { createCompetitionMock } from '../../frontend/src/features/admin/competition/competitionMock.js';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const memory = () => {
  const data = new Map();
  return { data, getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
};
const seed = () => {
  const storage = memory();
  const teams = createMockTeamsAdapter({ storage });
  teams.setEnabled('TM-0005', true);
  const control = createCompetitionMock({ teams: teams.list(), storage });
  control.transition('startPhaseOne');
  control.transition('endPhaseOne');
  storage.setItem('code-competition-scores-v1', JSON.stringify({
    teams: control.snapshot().teams.map((team) => ({ ...team, points: 0, solved: 0, submissions: 0 })),
    transactions: [], submissions: [], activity: [], serial: 0,
  }));
  return Object.fromEntries(storage.data);
};

test('ADMIN confirms zero-point ties once; Bracket and TEAM share the frozen seeded draw across refresh', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const context = await browser.newContext();
  await context.addInitScript((data) => {
    if (localStorage.getItem('code-competition-context-v1')) return;
    for (const [key, value] of Object.entries(data)) localStorage.setItem(key, value);
  }, seed());
  const admin = await context.newPage();
  const team = await context.newPage();
  await admin.goto('http://localhost:3014/brackets?role=admin');
  assert.equal(await admin.getByRole('button', { name: 'Generate Bracket' }).isDisabled(), true);
  await team.goto('http://localhost:3014/leaderboard?team=TM-0001');
  await team.locator('.clb-rank').first().waitFor();
  const provisional = await team.locator('.clb-rank').allTextContents();
  assert.ok(provisional.length >= 16 && provisional.every((rank) => rank.trim() === '01'));
  await admin.goto('http://localhost:3014/settings?role=admin');
  await admin.getByRole('button', { name: 'Confirm Phase One rankings' }).click();
  await admin.getByRole('button', { name: 'Confirm mock action' }).click();
  await admin.waitForFunction(() => JSON.parse(localStorage.getItem('code-competition-scores-v1')).confirmedPhaseOneRankings?.length === 16);
  const confirmed = await admin.evaluate(() => JSON.parse(localStorage.getItem('code-competition-scores-v1')));
  assert.equal(confirmed.phaseOneDraws.length, 1);
  assert.equal(confirmed.phaseOneDraws[0].order.length, 16);
  const names = await admin.evaluate(async (ranking) => {
    const { teamsAdapter } = await import('/src/features/admin/sharedMock.js');
    const byId = new Map(teamsAdapter.list().map((team) => [team.id, team.name]));
    return ranking.map((entry) => byId.get(entry.teamId));
  }, confirmed.confirmedPhaseOneRankings);
  await team.reload();
  await team.locator('.clb-team-name').first().waitFor();
  assert.deepEqual(await team.locator('.clb-team-name').allTextContents(), names);
  await admin.goto('http://localhost:3014/leaderboard?role=admin');
  await admin.locator('.clb-team-name').first().waitFor();
  assert.deepEqual(await admin.locator('.clb-team-name').allTextContents(), names);
  const projector = await context.newPage();
  await projector.goto('http://localhost:3014/projector/login');
  await projector.getByLabel('Account').fill('PROJECTOR');
  await projector.getByLabel('Password').fill('PROJECTOR-DEMO');
  await projector.getByRole('button', { name: 'Enter projector workspace' }).click();
  await projector.getByRole('link', { name: 'Live Ranking' }).click();
  await projector.getByText(names[0]).first().waitFor();
  assert.equal((await projector.locator('main').first().innerText()).includes(names[0]), true);
  await projector.getByRole('link', { name: 'Phase One Leader' }).click();
  await projector.getByRole('region', { name: new RegExp(`ranking leader: ${names[0]}`, 'i') }).waitFor();
  await admin.goto('http://localhost:3014/brackets?role=admin');
  await admin.getByRole('button', { name: 'Generate Bracket' }).click();
  await admin.waitForFunction(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')).teams.length === 16);
  const bracket = await admin.evaluate(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')));
  assert.deepEqual(bracket.teams.map((entry) => entry.id), confirmed.confirmedPhaseOneRankings.map((entry) => entry.teamId));
  const matchup = await admin.evaluate(async () => (await import('/src/features/admin/sharedMock.js')).tournamentAdapter.snapshot().bracket.upper[0].matches[0]);
  assert.equal(matchup.home.team.id, confirmed.confirmedPhaseOneRankings[0].teamId);
  assert.equal(matchup.away.team.id, confirmed.confirmedPhaseOneRankings[15].teamId);
  await team.goto('http://localhost:3014/brackets?team=TM-0001');
  assert.equal(await team.locator('main').first().innerText().then((text) => text.includes('16 teams')), true);
  const teamMatch = await team.evaluate(async () => (await import('/src/features/admin/sharedMock.js')).tournamentAdapter.snapshot().bracket.upper[0].matches[0]);
  assert.equal(teamMatch.home.team.id, matchup.home.team.id);
  await admin.reload();
  assert.deepEqual(await admin.evaluate(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')).teams.map((entry) => entry.id)), bracket.teams.map((entry) => entry.id));
  t.diagnostic(JSON.stringify({ admin: admin.url(), team: team.url(), first: confirmed.confirmedPhaseOneRankings[0].teamId }));
});
