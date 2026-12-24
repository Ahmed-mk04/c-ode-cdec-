// Isolated Chrome development regression; see tests/browser/README.md.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { createTournamentSchedule, TOURNAMENT_STAGES } from '../../frontend/src/features/admin/tournament/tournamentSchedule.js';
import { emptyChallenge } from '../../frontend/src/features/admin/challenges/challengeModel.js';

const { chromium } = createRequire(import.meta.url)('playwright-core');

test('ADMIN Start Stage shows VS only to assigned TEAM clients, then unlocks the shared clock', async (t) => {
  let now = Date.now() - 90_000;
  const roster = Array.from({ length: 16 }, (_, i) => ({ id: `TM-${String(i + 1).padStart(4, '0')}`, name: `Team ${i + 1}`, emblem: '/images/battle-intro/shadow-crest.svg' }));
  const schedule = createTournamentSchedule({ now: () => now });
  schedule.seed(roster);
  const challenge = { ...emptyChallenge(), id: 'SIM-VS-04', title: 'VS integration test', status: 'published', phase: 'knockout', tournamentStage: 3, function: { name: 'solve', parameters: [{ name: 'n', type: 'integer' }], returnType: 'integer' } };
  for (let stage = 0; stage < 3; stage++) {
    schedule.startStage(stage, { countdownSeconds: 1, durationSeconds: 1, challengeIds: [challenge.id] }, [challenge]);
    now += 3000;
    for (const id of TOURNAMENT_STAGES[stage].matches) schedule.confirmResult(id, [2, 1]);
  }
  schedule.configureStage(3, { durationMinutes: 1 });
  const seeded = schedule.snapshot();
  const match = seeded.bracket.lower[2].matches[0];
  assert.equal(TOURNAMENT_STAGES[3].matches.includes(match.id), true);
  const participants = [match.home.team.id, match.away.team.id];
  const unrelated = roster.find((team) => !seeded.bracket.lower[2].matches.some((m) =>
    [m.home.team?.id, m.away.team?.id].includes(team.id)));
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const context = await browser.newContext();
  await context.addInitScript(() => {
    const AudioElement = window.Audio;
    window.Audio = function (...args) {
      const audio = new AudioElement(...args);
      if (args[0]?.endsWith('/conan-theme.mp3')) {
        window.__conan = audio;
        window.__conanEvents = [];
        for (const event of ['pause', 'playing', 'ended', 'emptied']) {
          audio.addEventListener(event, () => window.__conanEvents.push([event, audio.currentTime]));
        }
      }
      return audio;
    };
    window.Audio.prototype = AudioElement.prototype;
  });
  await context.addInitScript(({ seeded, challenge }) => {
    if (localStorage.getItem('code-tournament-preview-v1')) return;
    const { teams, results, confirmedAt, sessions, configs, ceremony } = seeded;
    localStorage.setItem('code-tournament-preview-v1', JSON.stringify({ teams, results, confirmedAt, sessions, configs, ceremony }));
    localStorage.setItem('code-competition-context-v1', JSON.stringify({ phase: 'knockout', waves: [], participantMusicMuted: false }));
    localStorage.setItem('code-challenge-public-preview-v1', JSON.stringify([challenge]));
    localStorage.setItem('code-challenge-admin-session-v1', JSON.stringify([challenge]));
    // These fixture matches already finished before this VS test begins.
    // A new profile otherwise correctly recovers their unseen result events.
    for (const team of teams) {
      for (const [id, time] of Object.entries(confirmedAt)) {
        localStorage.setItem(`code-result-seen:${team.id}:${id}:${time}`, 'COMPLETED');
      }
    }
  }, { seeded, challenge });
  const admin = await context.newPage();
  const teams = await Promise.all([...participants, unrelated.id].map(async (id) => {
    const page = await context.newPage();
    await page.goto(`http://localhost:3014/?team=${id}`);
    await page.getByLabel('Participant music volume').click();
    await page.waitForFunction(() => window.__conan?.currentTime > 0.1);
    return page;
  }));
  await teams[1].getByRole('navigation', { name: 'Bottom Navigation' }).getByRole('link', { name: 'Rules' }).click();
  await teams[2].getByRole('navigation', { name: 'Bottom Navigation' }).getByRole('link', { name: 'My Team' }).click();
  await admin.goto('http://localhost:3014/settings?role=admin');
  await admin.getByRole('button', { name: 'Start Stage 4' }).click();
  await admin.getByRole('button', { name: 'Confirm mock action' }).click();
  for (const page of teams.slice(0, 2)) {
    const intro = page.locator('[data-presentation="intro"][data-team-match]');
    await intro.waitFor({ timeout: 5000 });
    assert.equal(await intro.getAttribute('data-team-match'), match.id);
    assert.match(await intro.getAttribute('aria-label'), new RegExp(match.home.team.name));
    const paused = await page.evaluate(() => ({
      paused: window.__conan.paused, time: window.__conan.currentTime,
      events: window.__conanEvents,
    }));
    assert.equal(paused.paused, true);
    assert.ok(paused.time > 0.1);
    assert.equal(paused.events.at(-1)?.[0], 'pause');
  }
  assert.equal(await teams[2].locator('[data-presentation="intro"]').count(), 0);
  await teams[1].reload();
  assert.equal(await teams[1].locator('[data-presentation="intro"]').count(), 0);
  const start = await teams[0].evaluate(() => ({ audio: document.querySelector('.participant-music')?.innerText, phase: document.querySelector('.bi-root')?.dataset.phase }));
  t.diagnostic(JSON.stringify({ match: match.id, participants, unrelated: unrelated.id, start }));
  await teams[0].locator('.bi-root[data-phase="countdown"]').waitFor({ timeout: 12000 });
  await teams[0].locator('[data-presentation="intro"]').waitFor({ state: 'detached', timeout: 16000 });
  const resumed = await teams[0].evaluate(() => ({
    time: window.__conan.currentTime, paused: window.__conan.paused,
    events: window.__conanEvents,
  }));
  assert.equal(resumed.paused, false);
  assert.ok(resumed.time > 0.1);
  t.diagnostic(JSON.stringify({ resumed }));
  await teams[0].goto(`http://localhost:3014/arena?team=${participants[0]}`);
  assert.equal(await teams[0].locator('[data-presentation="intro"]').count(), 0);
  await teams[0].getByText('VS integration test').first().waitFor({ timeout: 5000 });
  await teams[2].goto(`http://localhost:3014/arena?team=${unrelated.id}`);
  assert.equal(await teams[2].getByText('VS integration test').count(), 0);
  const stage = await teams[0].evaluate(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')).sessions.at(-1));
  assert.equal(stage.matchStart, stage.countdownStartedAt + 10_000);
  assert.equal(stage.endsAt, stage.matchStart + 60_000);
  const adminStage = await admin.evaluate(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')).sessions.at(-1));
  assert.deepEqual(adminStage, stage);
  assert.ok(await admin.getByRole('timer', { name: 'Competition countdown' }).count());
  await teams[0].reload();
  assert.equal(await teams[0].locator('[data-presentation="intro"]').count(), 0);
  assert.equal((await teams[0].evaluate(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')).sessions.at(-1))).matchStart, stage.matchStart);
  t.diagnostic(JSON.stringify({ stage, clock: Date.now() }));
});
