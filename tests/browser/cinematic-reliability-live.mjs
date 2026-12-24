import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createTournamentSchedule, TOURNAMENT_STAGES } from '../../frontend/src/features/admin/tournament/tournamentSchedule.js';
import { createMockTeamsAdapter } from '../../frontend/src/features/admin/teams/mockTeamsAdapter.js';
import { teamMatchContext } from '../../frontend/src/features/admin/tournament/teamMatchContext.js';

const { chromium } = createRequire(import.meta.url)('playwright-core');
test('interrupted commitment, two ADMIN tabs and terminal-loser presentation', async (t) => {
  let now = Date.now() - 5000;
  const roster = createMockTeamsAdapter().list();
  const schedule = createTournamentSchedule({ now: () => now });
  schedule.seed(roster);
  const challenges = [{ id: 'C', status: 'published' }];
  schedule.startStage(0, { countdownSeconds: 0, durationSeconds: 1, challengeIds: ['C'] }, challenges);
  now += 1000;
  for (const id of TOURNAMENT_STAGES[0].matches) schedule.confirmResult(id, [1, 0]);
  now = Date.now();
  schedule.startStage(1, { countdownSeconds: 0, durationSeconds: 120, challengeIds: ['C'] }, challenges);
  const seeded = schedule.snapshot();
  const match = seeded.bracket.lower[0].matches.find((entry) =>
    [entry.home.team.id, entry.away.team.id].every((id) => roster.find((item) => item.id === id)?.account === 'Enabled'));
  assert.ok(match);
  const participants = [match.home.team.id, match.away.team.id];
  const prior = participants.flatMap((id) => teamMatchContext(seeded, id).confirmed.map((entry) =>
    `code-result-seen:${id}:${entry.id}:${seeded.confirmedAt[entry.id]}`));
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const context = await browser.newContext();
  await context.addInitScript(({ initial, priorKeys }) => {
    if (localStorage.getItem('code-tournament-preview-v1')) return;
    localStorage.setItem('code-tournament-preview-v1', JSON.stringify(initial));
    localStorage.setItem('code-competition-context-v1', JSON.stringify({ phase: 'knockout', waves: [], participantMusicMuted: true }));
    for (const key of priorKeys) localStorage.setItem(key, 'COMPLETED');
  }, { initial: seeded, priorKeys: prior });
  const admin = await context.newPage();
  await admin.goto('http://localhost:3014/settings?role=admin');
  await admin.evaluate(async ({ id, teamId }) => {
    const { competitionAdapter } = await import('/src/features/admin/sharedMock.js');
    await competitionAdapter.adjustMatch(id, teamId, 12, 'Isolated elimination test');
  }, { id: match.id, teamId: match.home.team.id });
  const interrupted = await admin.evaluate(async () => {
    const { competitionAdapter } = await import('/src/features/admin/sharedMock.js');
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'code-tournament-preview-v1' && JSON.parse(value).sessions.at(-1).lifecycle === 'COMPLETED') throw new Error('injected write failure');
      return original.call(this, key, value);
    };
    try { await competitionAdapter.endTournamentStage(true); } catch (error) { return error.message; }
    finally { Storage.prototype.setItem = original; }
  });
  assert.match(interrupted, /injected write failure/);
  const before = await admin.evaluate(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')));
  assert.equal(before.sessions[1].lifecycle, 'READY_TO_FINALIZE');
  assert.equal(before.results[match.id], undefined);
  const admin2 = await context.newPage();
  await admin2.goto('http://localhost:3014/settings?role=admin');
  await Promise.all([admin, admin2].map((page) => page.evaluate(async () => {
    const { competitionAdapter } = await import('/src/features/admin/sharedMock.js');
    await competitionAdapter.resumeStageBarrier();
  })));
  const committed = await admin.evaluate(() => JSON.parse(localStorage.getItem('code-tournament-preview-v1')));
  assert.equal(committed.sessions[1].lifecycle, 'COMPLETED');
  assert.deepEqual(committed.results[match.id], [12, 0]);
  assert.equal(Object.keys(committed.results).filter((id) => id === match.id).length, 1);
  const winner = await context.newPage();
  const loser = await context.newPage();
  const unrelated = await context.newPage();
  await Promise.all([
    winner.goto(`http://localhost:3014/rules?team=${participants[0]}`),
    loser.goto(`http://localhost:3014/leaderboard?team=${participants[1]}`),
    unrelated.goto(`http://localhost:3014/brackets?team=${roster.find((entry) => entry.account === 'Enabled' && !participants.includes(entry.id)).id}`),
  ]);
  await winner.locator(`[data-presentation="result"][data-team-match="${match.id}"]`).waitFor();
  await loser.locator(`[data-presentation="result"][data-team-match="${match.id}"]`).waitFor();
  assert.match(await winner.locator('[data-presentation="result"]').innerText(), new RegExp(match.home.team.name.toUpperCase()));
  assert.match(await loser.locator('[data-presentation="result"]').innerText(), new RegExp(match.away.team.name.toUpperCase()));
  assert.match(await loser.locator('[data-presentation="result"]').innerText(), /ELIMINATED/);
  assert.equal(await unrelated.locator(`[data-team-match="${match.id}"]`).count(), 0);
  const keys = participants.map((id) => `code-result-seen:${id}:${match.id}:${committed.confirmedAt[match.id]}`);
  assert.deepEqual(await admin.evaluate((items) => items.map((key) => localStorage.getItem(key)), keys), ['PLAYING', 'PLAYING']);
  await Promise.all([winner, loser].map((page) => page.locator(`[data-team-match="${match.id}"]`).waitFor({ state: 'detached', timeout: 16000 })));
  assert.deepEqual(await admin.evaluate((items) => items.map((key) => localStorage.getItem(key)), keys), ['COMPLETED', 'COMPLETED']);
  await Promise.all([winner.reload(), loser.reload()]);
  await Promise.all([winner, loser].map((page) => page.locator('.participant-music').waitFor()));
  await winner.waitForTimeout(700);
  assert.equal(await winner.locator(`[data-team-match="${match.id}"]`).count(), 0);
  assert.equal(await loser.locator(`[data-team-match="${match.id}"]`).count(), 0);
  await winner.goto(`http://localhost:3014/team?team=${participants[0]}`);
  await loser.goto(`http://localhost:3014/rules?team=${participants[1]}`);
  await Promise.all([winner, loser].map((page) => page.locator('.participant-music').waitFor()));
  await winner.waitForTimeout(700);
  assert.equal(await winner.locator(`[data-team-match="${match.id}"]`).count(), 0);
  assert.equal(await loser.locator(`[data-team-match="${match.id}"]`).count(), 0);
});

test('participant music pauses and resumes at the observed audio position', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const context = await browser.newContext();
  await context.addInitScript(() => {
    const NativeAudio = window.Audio;
    window.__participantAudio = [];
    window.Audio = function (...args) {
      const audio = new NativeAudio(...args);
      if (String(args[0]).includes('conan-theme')) {
        const trace = [];
        const play = audio.play.bind(audio);
        const pause = audio.pause.bind(audio);
        audio.play = () => { trace.push({ type: 'play', time: audio.currentTime }); return play(); };
        audio.pause = () => { const value = pause(); trace.push({ type: 'pause', time: audio.currentTime }); return value; };
        window.__participantAudio.push({ audio, trace });
      }
      return audio;
    };
  });
  const admin = await context.newPage();
  await admin.goto('http://localhost:3014/settings?role=admin');
  const match = await admin.evaluate(async () => {
    const { competitionAdapter: c, tournamentAdapter: t, teamsAdapter: r } = await import('/src/features/admin/sharedMock.js');
    t.seed(r.list());
    c.setParticipantMusicMuted(false);
    c.transition('startPhaseOne'); c.transition('endPhaseOne'); c.transition('beginKnockout');
    t.startStage(0, { countdownSeconds: 0, durationSeconds: 120, challengeIds: ['C'] }, [{ id: 'C', status: 'published' }]);
    const first = t.snapshot().bracket.upper[0].matches[0];
    await c.adjustMatch(first.id, first.home.team.id, 9, 'Music test');
    return first;
  });
  const team = await context.newPage();
  await team.goto(`http://localhost:3014/brackets?team=${match.home.team.id}`);
  await team.getByRole('heading', { name: /Tournament Bracket/i }).click();
  try {
    await team.waitForFunction(() => window.__participantAudio.length > 0 && !window.__participantAudio.at(-1).audio.paused, null, { timeout: 5000 });
  } catch (error) {
    t.diagnostic(JSON.stringify(await team.evaluate(() => ({
      count: window.__participantAudio.length,
      audio: window.__participantAudio.map(({ audio }) => ({ paused: audio.paused, muted: audio.muted, src: audio.currentSrc, error: audio.error?.code })),
      controls: document.querySelector('.participant-music')?.innerText,
    }))));
    throw error;
  }
  await team.evaluate(() => { window.__participantAudio.at(-1).audio.currentTime = 5; });
  await team.waitForFunction(() => !window.__participantAudio.at(-1).audio.seeking);
  const preferences = await team.evaluate(() => ({
    volume: window.__participantAudio.at(-1).audio.volume, muted: window.__participantAudio.at(-1).audio.muted,
  }));
  await admin.evaluate(async () => {
    const { competitionAdapter } = await import('/src/features/admin/sharedMock.js');
    await competitionAdapter.endTournamentStage(true);
  });
  await team.locator('[data-presentation="result"][data-team-match="W1"]').waitFor();
  await team.waitForFunction(() => window.__participantAudio.at(-1).audio.paused);
  const paused = await team.evaluate(() => window.__participantAudio.at(-1).audio.currentTime);
  const key = await admin.evaluate((teamId) => {
    const state = JSON.parse(localStorage.getItem('code-tournament-preview-v1'));
    return `code-result-seen:${teamId}:W1:${state.confirmedAt.W1}`;
  }, match.home.team.id);
  assert.equal(await admin.evaluate((id) => localStorage.getItem(id), key), 'PLAYING');
  await team.locator('[data-presentation="result"]').waitFor({ state: 'detached', timeout: 16000 });
  await team.waitForFunction(() => !window.__participantAudio.at(-1).audio.paused);
  const evidence = await team.evaluate(() => {
    const { audio, trace } = window.__participantAudio.at(-1);
    return { count: window.__participantAudio.length, playing: window.__participantAudio.filter((item) => !item.audio.paused).length, volume: audio.volume, muted: audio.muted, trace };
  });
  const pause = evidence.trace.findLastIndex((entry) => entry.type === 'pause');
  const resume = evidence.trace.slice(pause + 1).find((entry) => entry.type === 'play');
  assert.ok(resume);
  assert.equal(evidence.trace[pause].time, resume.time);
  assert.equal(paused, resume.time);
  assert.equal(evidence.playing, 1);
  assert.deepEqual({ volume: evidence.volume, muted: evidence.muted }, preferences);
  assert.equal(await admin.evaluate((id) => localStorage.getItem(id), key), 'COMPLETED');
  t.diagnostic(JSON.stringify({ paused, resumed: resume.time, preferences, constructedAudioElements: evidence.count, simultaneouslyPlaying: evidence.playing }));
});
