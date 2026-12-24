import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright-core');

test('Sudden Death immediately plays the existing result cinematic for both participants before timeout', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  // Isolated test context: never attaches to or changes the user's Chrome data.
  const context = await browser.newContext();
  await context.addInitScript(() => {
    const NativeAudio = window.Audio;
    window.__resultMusic = [];
    window.Audio = function (...args) {
      const audio = new NativeAudio(...args);
      if (String(args[0]).includes('conan-theme')) {
        const trace = [];
        const play = audio.play.bind(audio);
        const pause = audio.pause.bind(audio);
        audio.play = () => { trace.push({ type: 'play', time: audio.currentTime }); return play(); };
        audio.pause = () => { const result = pause(); trace.push({ type: 'pause', time: audio.currentTime }); return result; };
        window.__resultMusic.push({ audio, trace });
      }
      return audio;
    };
  });
  const errors = [];
  context.on('page', (page) => page.on('pageerror', (error) => errors.push(error.message)));
  const admin = await context.newPage();
  await admin.goto('http://localhost:3014/settings?role=admin');
  const match = await admin.evaluate(async () => {
    const { competitionAdapter: c, tournamentAdapter: s, teamsAdapter: r, challengesAdapter: a } = await import('/src/features/admin/sharedMock.js');
    const { importTemplate } = await import('/src/features/admin/challenges/challengeModel.js');
    const challenge = { ...structuredClone(importTemplate.challenges[0]), id: 'SD-PRESENTATION-TEST', phase: 'sudden-death', waveId: null, wave: '', tournamentStage: null };
    a.importChallenges([challenge], 'published');
    s.seed(r.list());
    c.setParticipantMusicMuted(false);
    c.transition('startPhaseOne'); c.transition('endPhaseOne'); c.transition('beginKnockout');
    s.startStage(0, { countdownSeconds: 0, durationSeconds: 120, challengeIds: ['C'] }, [{ id: 'C', status: 'published' }]);
    await c.endTournamentStage(true);
    await c.startSuddenDeath(challenge.id);
    return s.snapshot().bracket.upper[0].matches.find((match) =>
      [match.home.team.id, match.away.team.id].every((id) => r.list().find((team) => team.id === id)?.account === 'Enabled'));
  });
  assert.ok(match);
  const winner = await context.newPage();
  const loser = await context.newPage();
  const unrelated = await context.newPage();
  const hidden = await context.newPage();
  await hidden.addInitScript(() => Object.defineProperty(document, 'visibilityState', { get: () => 'hidden' }));
  const scene = (page) => page.locator(`[data-presentation="result"][data-team-match="${match.id}"]`);
  await Promise.all([
    winner.goto(`http://localhost:3014/arena?team=${match.away.team.id}`),
    loser.goto(`http://localhost:3014/arena?team=${match.home.team.id}`),
    unrelated.goto(`http://localhost:3014/rules?team=${match.id === 'W1' ? 'TM-0002' : 'TM-0001'}`),
    hidden.goto(`http://localhost:3014/arena?team=${match.away.team.id}`),
  ]);
  await winner.locator('.ae-footer-scoreboard').waitFor();
  await winner.locator('.arena-bar img').click();
  await winner.waitForFunction(() => window.__resultMusic?.some(({ audio }) => !audio.paused && audio.currentTime > 0));
  const committed = await admin.evaluate(async (match) => {
    const { competitionAdapter: c, tournamentAdapter: s } = await import('/src/features/admin/sharedMock.js');
    const { SUDDEN_DEATH_SCORING } = await import('/src/features/admin/tournament/suddenDeath.js');
    const attempt = s.snapshot().sessions[0].suddenDeaths[0];
    const request = { id: 'SD-RESULT-REQUEST', teamId: match.away.team.id, challengeId: attempt.challengeId,
      attemptId: attempt.id, matchId: match.id, phase: 'sudden-death', language: 'python', code: 'return 1' };
    await c.acceptSubmission(request);
    await c.finishSubmission(request.id, { ...request, verdict: 'accepted', scoring: SUDDEN_DEATH_SCORING });
    return s.snapshot();
  }, match);
  assert.ok(committed.sessions[0].suddenDeaths[0].endsAt - Date.now() > 240000);
  await Promise.all([scene(winner).waitFor({ timeout: 5000 }), scene(loser).waitFor({ timeout: 5000 })]);
  await winner.waitForFunction(() => window.__resultMusic?.at(-1)?.audio.paused);
  assert.equal(await scene(hidden).count(), 0);
  for (const page of [winner, loser]) {
    assert.equal(await scene(page).locator('.bv-root--b').count(), 1);
    assert.equal(await scene(page).locator('.bv-position--loser .bv-fragment').count(), 4);
    assert.match(await scene(page).locator('.bv-position--winner').innerText(), new RegExp(match.away.team.name.toUpperCase()));
    assert.match(await scene(page).locator('.bv-position--loser').innerText(), /TRANSFERRED/);
  }
  assert.equal(await unrelated.locator('[data-presentation="result"]').count(), 0);
  await Promise.all([scene(winner).waitFor({ state: 'detached', timeout: 16000 }), scene(loser).waitFor({ state: 'detached', timeout: 16000 })]);
  await winner.waitForFunction(() => window.__resultMusic?.at(-1) && !window.__resultMusic.at(-1).audio.paused);
  const trace = await winner.evaluate(() => window.__resultMusic.at(-1).trace);
  const pause = trace.findLastIndex((entry) => entry.type === 'pause');
  const resumed = trace.slice(pause + 1).find((entry) => entry.type === 'play');
  assert.ok(resumed, 'participant soundtrack resumes after result');
  assert.ok(Math.abs(resumed.time - trace[pause].time) < 0.25, 'soundtrack position is preserved');
  await Promise.all([winner.reload(), loser.reload()]);
  await Promise.all([winner, loser].map((page) => page.locator('.participant-music').waitFor()));
  assert.equal(await scene(winner).count(), 0);
  assert.equal(await scene(loser).count(), 0);
  await winner.goto(`http://localhost:3014/rules?team=${match.away.team.id}`);
  await winner.locator('.participant-music').waitFor();
  assert.equal(await scene(winner).count(), 0);
  assert.deepEqual(errors, []);
});
