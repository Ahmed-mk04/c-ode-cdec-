import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { CHAMPION_AUDIO_ASSETS, createChampionAudio } from './championAudio.js';

const saved = { window: globalThis.window, Audio: globalThis.Audio, BroadcastChannel: globalThis.BroadcastChannel };
let clips;
let ramps;
class Param {
  constructor(value = 1) { this.value = value; }
  cancelScheduledValues() {}
  setValueAtTime(value) { this.value = value; }
  linearRampToValueAtTime(value, time) { ramps.push({ value, time }); this.value = value; }
}
class Node {
  constructor() { this.gain = new Param(); }
  connect(node) { return node; }
  disconnect() {}
}
class Context {
  constructor() { this.state = 'suspended'; this.currentTime = 0; this.destination = {}; }
  createGain() { return new Node(); }
  createDynamicsCompressor() { return { threshold: {}, knee: {}, ratio: {}, attack: {}, release: {}, connect() { return this; }, disconnect() {} }; }
  createMediaElementSource() { return new Node(); }
  resume() { this.state = 'running'; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
  close() { this.state = 'closed'; return Promise.resolve(); }
}
class Media {
  constructor(src = '') { this.src = src; this.paused = true; this.readyState = 1; this.duration = 60; this.currentTime = 0; this.plays = 0; clips.push(this); }
  play() { this.paused = false; this.plays += 1; return Promise.resolve(); }
  pause() { this.paused = true; }
  load() {}
  removeAttribute(name) { if (name === 'src') this.src = ''; }
  addEventListener() {}
  end() { this.onended?.(); }
}

beforeEach(() => {
  clips = [];
  ramps = [];
  globalThis.window = { AudioContext: Context, setTimeout, clearTimeout };
  globalThis.Audio = Media;
  globalThis.BroadcastChannel = undefined;
});
afterEach(() => {
  globalThis.window = saved.window;
  globalThis.Audio = saved.Audio;
  globalThis.BroadcastChannel = saved.BroadcastChannel;
});

test('voice plays sequentially, and the next cue starts only on ended', async () => {
  const c = createChampionAudio();
  await c.unlock();
  let done = 0;
  c.announce(['championIntro', 'champion'], () => { done += 1; });
  const first = clips.find((clip) => clip.src === CHAMPION_AUDIO_ASSETS.announcer.championIntro);
  assert.equal(first.paused, false);
  assert.equal(clips.some((clip) => clip.src === CHAMPION_AUDIO_ASSETS.announcer.champion), false);
  first.end();
  const second = clips.find((clip) => clip.src === CHAMPION_AUDIO_ASSETS.announcer.champion);
  assert.equal(first.paused, true);
  assert.equal(second.paused, false);
  second.end();
  assert.equal(done, 1);
  c.dispose();
});

test('disabling announcer interrupts immediately and does not replay skipped cues', async () => {
  const c = createChampionAudio();
  await c.unlock();
  let done = 0;
  c.announce(['third', 'thirdCelebration'], () => { done += 1; });
  const voice = clips.find((clip) => clip.src === CHAMPION_AUDIO_ASSETS.announcer.third);
  c.setSettings({}, { announcer: false });
  assert.equal(voice.paused, true);
  assert.equal(done, 1);
  c.setSettings({}, { announcer: true });
  assert.equal(clips.some((clip) => clip.src === CHAMPION_AUDIO_ASSETS.announcer.thirdCelebration), false);
  c.dispose();
});

test('music and effects can be disabled independently of voice', async () => {
  const c = createChampionAudio();
  await c.unlock();
  c.setSettings({}, { music: false, effects: false });
  c.setStage('third');
  c.announce(['third'], () => {});
  assert.equal(clips.some((clip) => clip.src === CHAMPION_AUDIO_ASSETS.music.third), false);
  assert.equal(clips.some((clip) => clip.src === CHAMPION_AUDIO_ASSETS.announcer.third), true);
  c.setSettings({}, { music: true });
  const music = clips.find((clip) => clip.src === CHAMPION_AUDIO_ASSETS.music.third);
  assert.equal(music.paused, false);
  assert.equal(music.loop, true);
  c.dispose();
});

test('champion music continues into podium and reset stops it', async () => {
  const c = createChampionAudio();
  await c.unlock();
  c.setStage('champion');
  const music = clips.find((clip) => clip.src === CHAMPION_AUDIO_ASSETS.music.champion);
  c.celebrate();
  c.setStage('podium');
  assert.equal(music.plays, 1);
  assert.equal(music.paused, false);
  c.setStage('standby');
  assert.equal(music.paused, true);
  c.dispose();
});

test('closing fades podium music without announcing and can return to podium', async () => {
  const c = createChampionAudio();
  await c.unlock();
  c.setStage('champion');
  const music = clips.find((clip) => clip.src === CHAMPION_AUDIO_ASSETS.music.champion);
  c.setStage('podium');
  assert.equal(music.paused, false);
  assert.equal(music.plays, 1);
  ramps = [];
  c.setStage('closing');
  assert.equal(music.paused, false, 'music continues during the fade');
  assert.ok(ramps.some(({ value, time }) => value === 0 && time === 1.5), 'music fades over 1.5 seconds');
  assert.equal(clips.filter((clip) => Object.values(CHAMPION_AUDIO_ASSETS.announcer).includes(clip.src)).length, 0);
  await new Promise((resolve) => setTimeout(resolve, 1600));
  assert.equal(music.paused, true);
  c.setStage('podium');
  const restored = clips.find((clip) => clip.src === CHAMPION_AUDIO_ASSETS.music.champion);
  assert.ok(restored);
  assert.equal(restored.paused, false);
  c.dispose();
});

test('all disabled skips voice and preserves manual progression', async () => {
  const c = createChampionAudio();
  await c.unlock();
  c.setSettings({}, { announcer: false, music: false, effects: false, masterMute: true });
  c.setStage('champion');
  let result;
  c.announce(['championIntro', 'champion'], (reason) => { result = reason; });
  assert.equal(result, 'skipped');
  assert.equal(clips.length, 0);
  c.dispose();
});

test('master mute does not stop or recreate active music', async () => {
  const c = createChampionAudio();
  await c.unlock();
  c.setStage('third');
  const music = clips.find((clip) => clip.src === CHAMPION_AUDIO_ASSETS.music.third);
  c.setSettings({}, { masterMute: true });
  c.setSettings({}, { masterMute: false });
  assert.equal(music.paused, false);
  assert.equal(music.plays, 1);
  c.dispose();
});
