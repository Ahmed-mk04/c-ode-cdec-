// Isolated Chrome regression: Vite on localhost:3014 (fresh server) and project playwright-core.
// node --test tests/browser/rules-music.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const { chromium } = createRequire(import.meta.url)('playwright-core');

test('Rules preserves the playing TEAM element across entry, exit and return', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.addInitScript(() => {
    // Isolated mock competition with music allowed. Playback still needs a click.
    localStorage.setItem('code-competition-context-v1', JSON.stringify({
      phase: 'preparation', waves: [], participantMusicMuted: false,
    }));
    // ParticipantMusic uses a detached new Audio(), so observe the actual play call.
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
      if (this.src.endsWith('/audio/conan-theme.mp3')) {
        if (!window.musicTrace) {
          const events = [];
          window.musicTrace = { audio: this, events };
          for (const name of ['pause', 'seeking', 'emptied', 'ended', 'error', 'waiting']) {
            this.addEventListener(name, () => events.push([name, this.currentTime]));
          }
        }
        window.musicTrace.events.push([this === window.musicTrace.audio ? 'play' : 'replacement', this.currentTime]);
      }
      return play.apply(this, args);
    };
  });
  await page.goto('http://localhost:3014/?team=TM-0001');
  const nav = page.getByRole('navigation', { name: 'Bottom Navigation' });
  const go = (name) => nav.getByRole('link', { name, exact: true }).click();
  await go('Home');
  await page.waitForFunction(() => window.musicTrace?.audio.currentTime > 0.25);
  await page.evaluate(() => {
    window.musicTrace.events.length = 0;
    window.musicTrace.control = document.querySelector('.participant-music');
  });
  let previous = 0;
  async function check(path) {
    const state = await page.evaluate(() => {
      const { audio, events, control } = window.musicTrace;
      return {
        path: location.pathname, time: audio.currentTime, paused: audio.paused,
        muted: audio.muted, volume: audio.volume, src: new URL(audio.currentSrc).pathname,
        sameControl: control === document.querySelector('.participant-music'), events,
      };
    });
    t.diagnostic(JSON.stringify(state));
    assert.equal(state.path, path);
    assert.equal(state.sameControl, true);
    assert.equal(state.src, '/audio/conan-theme.mp3');
    assert.deepEqual(state.events, []);
    assert.ok(!state.paused && !state.muted && state.volume > 0 && state.time > previous);
    previous = state.time;
  }
  await check('/');
  await go('Rules');
  await page.locator('.pr-page').waitFor();
  await check('/rules');
  const start = previous;
  for (let i = 0; i < 5; i++) {
    await page.waitForTimeout(2100);
    await check('/rules');
  }
  assert.ok(previous - start >= 10);
  for (const [name, path] of [['Ranking', '/leaderboard'], ['Rules', '/rules'], ['My Team', '/team'], ['Rules', '/rules']]) {
    await go(name);
    await page.waitForURL(url => url.pathname === path);
    await page.waitForTimeout(500);
    await check(path);
  }
});
