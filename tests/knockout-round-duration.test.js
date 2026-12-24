import test from 'node:test';
import assert from 'node:assert/strict';
import { createTournamentSchedule } from '../frontend/src/features/admin/tournament/tournamentSchedule.js';

const storageFor = (data) => {
  const map = new Map(data ? [['code-tournament-preview-v1', JSON.stringify(data)]] : []);
  return { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
};
const saved = (durations, sessions = []) => ({
  teams: [], results: {}, sessions, configs: durations.map((durationMinutes) => durationMinutes == null ? null : { durationMinutes }), ceremony: false,
});

test('identical legacy durations migrate without changing historical sessions', () => {
  const session = { index: 0, status: 'running', matchStart: 100, endsAt: 60000 };
  const storage = storageFor(saved([30, 30, 30, 30, 30, 30, 30], [session]));
  const schedule = createTournamentSchedule({ storage });
  assert.equal(schedule.snapshot().knockoutRoundDurationMinutes, 30);
  assert.deepEqual(schedule.snapshot().sessions[0], session);
  assert.throws(() => schedule.setKnockoutRoundDuration(1, 0), /locked/);
  schedule.resetCompetition();
  assert.equal(createTournamentSchedule({ storage }).snapshot().knockoutRoundDurationMinutes, 30);
});

test('different legacy durations require an explicit choice that preserves a running deadline', () => {
  const session = { index: 0, status: 'running', matchStart: 100, endsAt: 60000 };
  const storage = storageFor(saved([10, 20, null, null, null, null, null], [session]));
  const schedule = createTournamentSchedule({ storage });
  assert.equal(schedule.snapshot().durationConflict, true);
  assert.equal(schedule.snapshot().knockoutRoundDurationMinutes, null);
  schedule.setKnockoutRoundDuration(0, 45);
  const reloaded = createTournamentSchedule({ storage });
  assert.equal(reloaded.snapshot().knockoutRoundDurationMinutes, 45);
  assert.deepEqual(reloaded.snapshot().sessions[0], session);
  assert.throws(() => reloaded.setKnockoutRoundDuration(1, 0), /locked/);
  reloaded.resetCompetition();
  assert.equal(createTournamentSchedule({ storage }).snapshot().knockoutRoundDurationMinutes, 45);
});
