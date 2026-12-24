// Isolated Chrome regression: Vite on localhost:3014 (fresh server) and project playwright-core.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { createTournamentSchedule, TOURNAMENT_STAGES } from '../../frontend/src/features/admin/tournament/tournamentSchedule.js';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const roster = Array.from({ length: 16 }, (_, i) => ({
  id: `TM-${String(i + 1).padStart(4, '0')}`, name: `Team ${i + 1}`,
  emblem: '/images/battle-intro/shadow-crest.svg',
}));

test('confirmed upper and lower bracket results reach only opponents, pause music and do not replay', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  for (const stage of [0, 1]) {
    let now = Date.now() - 60_000;
    const schedule = createTournamentSchedule({ now: () => now });
    schedule.seed(roster);
    if (stage === 0) now = Date.now();
    schedule.startStage(0, { countdownSeconds: 0, durationSeconds: stage === 0 ? 120 : 1, challengeIds: ['case'] }, [{ id: 'case', status: 'published' }]);
    if (stage === 1) {
      now += 3000;
      for (const id of TOURNAMENT_STAGES[0].matches) schedule.confirmResult(id, [3, 1]);
      now = Date.now();
      schedule.startStage(1, { countdownSeconds: 0, durationSeconds: 120, challengeIds: ['case'] }, [{ id: 'case', status: 'published' }]);
    }
    const seeded = schedule.snapshot();
    const match = stage === 0 ? seeded.bracket.upper[0].matches[0] : seeded.bracket.lower[0].matches[0];
    const ids = [match.home.team.id, match.away.team.id];
    const unrelated = roster.find((team) => !ids.includes(team.id));
    const context = await browser.newContext();
    await context.addInitScript(() => {
      const AudioElement = window.Audio;
      window.Audio = function (...args) {
        const audio = new AudioElement(...args);
        if (args[0]?.endsWith('/conan-theme.mp3')) {
          window.__conan = audio;
          window.__events = [];
          for (const type of ['pause', 'playing', 'ended', 'emptied']) audio.addEventListener(type, () => window.__events.push([type, audio.currentTime]));
        }
        return audio;
      };
      window.Audio.prototype = AudioElement.prototype;
    });
    await context.addInitScript(({ seeded }) => {
      if (localStorage.getItem('code-tournament-preview-v1')) return;
      const { teams, results, confirmedAt, sessions, configs, ceremony } = seeded;
      localStorage.setItem('code-tournament-preview-v1', JSON.stringify({ teams, results, confirmedAt, sessions, configs, ceremony }));
      localStorage.setItem('code-competition-context-v1', JSON.stringify({ phase: 'knockout', waves: [], participantMusicMuted: false }));
      for (const team of teams) {
        for (const [id, time] of Object.entries(confirmedAt)) {
          localStorage.setItem(`code-result-seen:${team.id}:${id}:${time}`, 'COMPLETED');
        }
      }
    }, { seeded });
    const pages = await Promise.all([...ids, unrelated.id].map(async (id, index) => {
      const page = await context.newPage();
      await page.goto(`http://localhost:3014/${index === 1 ? 'rules' : index === 2 ? 'team' : ''}?team=${id}`);
      await page.getByLabel('Participant music volume').click();
      await page.waitForFunction(() => window.__conan?.currentTime > 0.1);
      return page;
    }));
    const admin = await context.newPage();
    await admin.goto('http://localhost:3014/brackets?role=admin');
    assert.equal(await pages[0].locator('[data-presentation="result"]').count(), 0);
    await admin.getByRole('button', { name: new RegExp(`^Match ${match.id},`) }).click();
    await admin.evaluate(async (match) => {
      const { competitionAdapter } = await import('/src/features/admin/sharedMock.js');
      await competitionAdapter.adjustMatch(match.id, match.home.team.id, 3, 'Isolated result regression');
      await competitionAdapter.adjustMatch(match.id, match.away.team.id, 1, 'Isolated result regression');
    }, match);
    await admin.getByText('Official match score: 3 – 1').waitFor();
    await admin.goto('http://localhost:3014/settings?role=admin');
    await admin.getByRole('button', { name: 'End Stage', exact: true }).click();
    await admin.getByRole('button', { name: 'Confirm mock action' }).click();
    for (const page of pages.slice(0, 2)) {
      const result = page.locator('[data-presentation="result"]');
      await result.waitFor({ timeout: 5000 });
      assert.equal(await result.getAttribute('data-team-match'), match.id);
      await page.waitForFunction(() => window.__conan.paused);
      assert.ok((await page.evaluate(() => window.__conan.currentTime)) > 0.1);
      assert.equal(await result.getByRole('region', { name: /Match result:/ }).count(), 1);
      const label = await result.locator('.bv-eliminated strong').first().innerText();
      assert.equal(label, stage === 0 ? 'TRANSFERRED' : 'ELIMINATED');
      const profiles = await page.evaluate(async () => {
        const { teamsAdapter } = await import('/src/features/admin/sharedMock.js');
        return teamsAdapter.list().map(({ id, name }) => ({ id, name }));
      });
      assert.ok((await result.innerText()).toLowerCase().includes(profiles.find((team) => team.id === match.home.team.id).name.toLowerCase()));
      assert.ok((await result.innerText()).toLowerCase().includes(profiles.find((team) => team.id === match.away.team.id).name.toLowerCase()));
      assert.match(await result.innerText(), /3/);
      assert.match(await result.innerText(), /1/);
    }
    assert.equal(await pages[2].locator('[data-presentation="result"]').count(), 0);
    await Promise.all(pages.slice(0, 2).map((page) => page.locator('[data-presentation="result"]').waitFor({ state: 'detached', timeout: 14000 })));
    await pages[1].reload();
    await pages[1].locator('.participant-music').waitFor();
    assert.equal(await pages[1].locator('[data-presentation="result"]').count(), 0);
    await pages[0].waitForFunction(() => !window.__conan.paused, null, { timeout: 5000 });
    const audio = await pages[0].evaluate(() => ({ time: window.__conan.currentTime, paused: window.__conan.paused, events: window.__events }));
    assert.equal(audio.paused, false);
    assert.ok(audio.events.some(([name]) => name === 'pause'));
    assert.ok(audio.events.some(([name]) => name === 'playing'));
    const confirmed = await pages[0].evaluate((id) => JSON.parse(localStorage.getItem('code-tournament-preview-v1')).confirmedAt[id], match.id);
    assert.ok(Number.isFinite(confirmed));
    await pages[0].getByRole('navigation', { name: 'Bottom Navigation' }).getByRole('link', { name: 'My Team' }).click();
    await pages[0].getByRole('navigation', { name: 'Bottom Navigation' }).getByRole('link', { name: 'Home' }).click();
    assert.equal(await pages[0].locator('[data-presentation="result"]').count(), 0);
    t.diagnostic(JSON.stringify({ stage, match: match.id, teams: ids, unrelated: unrelated.id, audio }));
    await context.close();
  }
});
