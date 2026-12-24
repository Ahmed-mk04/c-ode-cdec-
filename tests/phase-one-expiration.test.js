import test from 'node:test';
import assert from 'node:assert/strict';
import { createCompetitionMock } from '../frontend/src/features/admin/competition/competitionMock.js';

const teams = [{ id: 'A', name: 'Alpha' }, { id: 'B', name: 'Bravo' }];
const scoring = { initialPoints: 100, decayInterval: 300, decayAmount: 10, minimumPoints: 10, wrongPenalty: 5 };
const create = (now, storage) => createCompetitionMock({ teams, now: () => now.value, storage });
const start = (control) => {
  control.setPhaseOneDuration(0, 1);
  control.transition('startPhaseOne');
};

test('shared duration locks; pause and resume preserve time; expiration uses the existing transition once', () => {
  const now = { value: 1000 };
  const data = new Map();
  const storage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const admin = create(now, storage);
  start(admin);
  assert.throws(() => admin.setPhaseOneDuration(0, 2), /before Phase One/);
  now.value += 20_000;
  admin.transition('pause');
  assert.equal(admin.snapshot().phaseOneClock.remainingMs, 40_000);
  now.value += 90_000;
  admin.transition('resume');
  assert.equal(admin.snapshot().phaseOneClock.endsAt, now.value + 40_000);
  const team = create(now, storage);
  assert.equal(team.snapshot().phaseOneClock.endsAt, admin.snapshot().phaseOneClock.endsAt);
  now.value += 40_000;
  assert.throws(() => admin.unlockWave('missing'), /Waves can only unlock/);
  assert.throws(() => admin.transition('pause'), /expired/);
  admin.transition('endPhaseOne');
  assert.equal(admin.snapshot().phase, 'phase-one-ended');
  team.refreshScores();
  assert.equal(team.snapshot().phase, 'phase-one-ended');
  assert.throws(() => team.transition('endPhaseOne'), /not available/);
  assert.equal(admin.snapshot().confirmedPhaseOneRankings, null);
  admin.resetCompetition();
  assert.equal(admin.snapshot().phase, 'preparation');
  assert.equal(admin.snapshot().phaseOneClock, null);
  assert.equal(admin.snapshot().phaseOneDurationMinutes, 1);
});

test('accepted pending judgment survives expiry and is applied once before confirmation', () => {
  const now = { value: 1000 };
  const data = new Map();
  const storage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const admin = create(now, storage);
  start(admin);
  const request = { id: 'req-1', teamId: 'A', challengeId: 'case', phase: 'phase-one', at: now.value };
  admin.acceptSubmission(request);
  now.value += 60_000;
  assert.throws(() => admin.acceptSubmission({ ...request, id: 'late', at: now.value }), /closed/);
  admin.transition('endPhaseOne');
  assert.throws(() => admin.confirmPhaseOneRankings(), /pending/);
  const verdict = { teamId: 'A', challengeId: 'case', phase: 'phase-one', verdict: 'accepted', scoring };
  const judge = create(now, storage);
  const result = judge.finishSubmission(request.id, verdict);
  assert.equal(result.amount, 100);
  assert.deepEqual(judge.finishSubmission(request.id, verdict), result);
  admin.refreshScores();
  assert.equal(admin.snapshot().teams.find((team) => team.id === 'A').points, 100);
  assert.equal(admin.snapshot().submissions.length, 1);
  assert.throws(() => admin.recordVerdict(verdict), /closed/);
  admin.confirmPhaseOneRankings();
  assert.equal(admin.snapshot().confirmedPhaseOneRankings[0].teamId, 'A');
});

test('manual early completion preserves progress and closes submissions', () => {
  const now = { value: 1000 };
  const control = create(now);
  start(control);
  control.transition('endPhaseOne');
  assert.equal(control.snapshot().phase, 'phase-one-ended');
  assert.throws(() => control.recordVerdict({ teamId: 'A', challengeId: 'case', phase: 'phase-one', verdict: 'accepted', scoring }), /closed/);
});
