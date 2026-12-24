import test from 'node:test';
import assert from 'node:assert/strict';
import { planStageFinalization } from '../frontend/src/features/admin/tournament/planStageFinalization.js';
import { createTournamentSchedule } from '../frontend/src/features/admin/tournament/tournamentSchedule.js';
import { teams } from '../frontend/src/features/bracket/previewData.js';

test('stage finalization planning waits for judging and never chooses a tied winner', () => {
  let now = 1000;
  const schedule = createTournamentSchedule({ now: () => now });
  schedule.seed(teams);
  schedule.startStage(0, { countdownSeconds: 0, durationSeconds: 1, challengeIds: ['C'] }, [{ id: 'C', status: 'published' }]);
  now = 2000;
  schedule.endStage();
  const tournament = schedule.snapshot();
  const waiting = planStageFinalization({ tournament, competition: { pendingSubmissions: [{ phase: 'knockout', stageIndex: 0 }] }, matchScores: () => [1, 0] });
  assert.equal(waiting.status, 'PENDING_SETTLEMENT');
  const plan = planStageFinalization({ tournament, competition: { pendingSubmissions: [] }, matchScores: (id) => id === 'W1' ? [3, 3] : [10, 5] });
  assert.equal(plan.matches.length, 8);
  assert.equal(plan.matches[0].status, 'TIE_BREAKER_REQUIRED');
  assert.equal(plan.matches[0].winnerId, undefined);
  assert.equal(plan.matches[1].winnerId, tournament.bracket.upper[0].matches[1].home.team.id);
  assert.deepEqual(schedule.snapshot().results, {});
});

test('interrupted result commit rolls back and retries without duplicate progression', () => {
  let now = 1000;
  let fail = false;
  const data = new Map();
  const storage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => {
    if (fail) throw new Error('interrupted'); data.set(key, value);
  } };
  const schedule = createTournamentSchedule({ storage, now: () => now });
  schedule.seed(teams);
  schedule.startStage(0, { countdownSeconds: 0, durationSeconds: 1, challengeIds: ['C'] }, [{ id: 'C', status: 'published' }]);
  now = 2000;
  schedule.endStage();
  schedule.advanceClosure('CLOSING', 'SETTLING');
  schedule.advanceClosure('SETTLING', 'READY_TO_FINALIZE');
  const plan = planStageFinalization({ tournament: schedule.snapshot(), competition: { pendingSubmissions: [] }, matchScores: (id) => id === 'W1' ? [5, 1] : [0, 0] });
  fail = true;
  assert.throws(() => schedule.commitStage(plan), /interrupted/);
  assert.equal(schedule.snapshot().sessions[0].lifecycle, 'READY_TO_FINALIZE');
  assert.deepEqual(schedule.snapshot().results, {});
  fail = false;
  schedule.commitStage(plan);
  const committed = schedule.snapshot();
  schedule.commitStage(plan);
  assert.deepEqual(schedule.snapshot(), committed);
  assert.equal(createTournamentSchedule({ storage }).snapshot().sessions[0].matchOutcomes.W2.status, 'TIE_BREAKER_REQUIRED');
});
