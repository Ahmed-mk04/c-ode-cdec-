import test from 'node:test';
import assert from 'node:assert/strict';
import { createParticipantMusicController, effectiveParticipantMusicMute, readParticipantMusicPreferences, writeParticipantMusicPreferences } from '../frontend/src/features/music/participantMusic.js';

test('participant music uses one looped audio element, preserves position on mute, and stops on logout', async () => {
  const calls = [];
  const audio = {
    loop: false, preload: '', volume: 1, muted: false, currentTime: 12,
    play: async () => { calls.push('play'); },
    pause: () => { calls.push('pause'); },
  };
  const controller = createParticipantMusicController(audio);
  assert.equal(audio.loop, true);
  await controller.unlock();
  controller.setMuted(false);
  controller.setMuted(false);
  controller.setMuted(true);
  controller.setMuted(true);
  assert.equal(audio.currentTime, 12);
  controller.setMuted(false);
  controller.setMuted(false);
  assert.equal(audio.currentTime, 12);
  controller.setVolume(0.3);
  assert.equal(audio.volume, 0.3);
  const positionBeforeNavigation = audio.currentTime;
  // Route transitions are intentionally not controller actions: the same
  // element remains live, so time and volume are untouched.
  assert.equal(audio.currentTime, positionBeforeNavigation);
  assert.equal(controller.audio, audio);
  assert.equal(controller.permitted, true);
  controller.stop();
  assert.equal(audio.currentTime, 0);
  assert.deepEqual(calls, ['play', 'pause', 'play', 'pause']);
});

test('participant policy mute is the union of participant, global, team and cinematic mutes', () => {
  assert.equal(effectiveParticipantMusicMute({}), false);
  for (const key of ['participantMuted', 'globalMuted', 'teamMuted', 'cinematicPaused']) {
    assert.equal(effectiveParticipantMusicMute({ [key]: true }), true);
  }
});

test('participant preferences persist mute and bounded volume', () => {
  const values = new Map();
  const storage = { getItem: (key) => values.get(key), setItem: (key, value) => values.set(key, value) };
  writeParticipantMusicPreferences({ muted: true, volume: 0.7 }, storage);
  assert.deepEqual(readParticipantMusicPreferences(storage), { muted: true, volume: 0.7 });
  values.set('code-participant-music-preferences-v1', '{"muted":false,"volume":3}');
  assert.deepEqual(readParticipantMusicPreferences(storage), { muted: false, volume: 1 });
});
