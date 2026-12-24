import test from 'node:test';
import assert from 'node:assert/strict';
import { createCompetitionMock } from '../frontend/src/features/admin/competition/competitionMock.js';
import { createTournamentSchedule, TOURNAMENT_STAGES } from '../frontend/src/features/admin/tournament/tournamentSchedule.js';
import { teamMatchContext, teamMatchWindow } from '../frontend/src/features/admin/tournament/teamMatchContext.js';

const teams = Array.from({ length: 16 }, (_, index) => ({ id: `T${index + 1}`, name: `Team ${index + 1}` }));
const scoring = { initialPoints: 100, decayInterval: 300, decayAmount: 10, minimumPoints: 10, wrongPenalty: 5 };
const setup = () => {
  const now = { value: 1000 };
  let competition;
  const schedule = createTournamentSchedule({
    now: () => now.value,
    hasPendingStage: (index) => competition.snapshot().pendingSubmissions.some((entry) =>
      entry.phase === 'knockout' && entry.stageIndex === index),
  });
  competition = createCompetitionMock({ teams, now: () => now.value, tournament: schedule, tournamentMode: 'shared' });
  schedule.seed(teams);
  competition.transition('startPhaseOne');
  competition.transition('endPhaseOne');
  competition.transition('beginKnockout');
  schedule.configureStage(0, { durationMinutes: 1 });
  schedule.startStage(0, { countdownSeconds: 10, durationSeconds: 60, challengeIds: ['case'] }, [{ id: 'case', status: 'published' }]);
  const match = schedule.snapshot().bracket.upper[0].matches[0];
  return { now, schedule, competition, match };
};

test('one deadline covers simultaneous matches; expiration ends once without confirming outcomes', () => {
  const { now, schedule, competition, match } = setup();
  const other = schedule.snapshot().bracket.upper[0].matches[1];
  const start = schedule.snapshot().sessions[0];
  assert.equal(start.matchStart, 11_000);
  assert.equal(start.endsAt, 71_000);
  for (const selected of [match, other]) {
    assert.equal(teamMatchWindow(teamMatchContext(schedule.snapshot(), selected.home.team.id), 'knockout', true, now.value), 'intro');
  }
  now.value = 11_000;
  schedule.pauseStage();
  now.value = 41_000;
  assert.equal(schedule.snapshot().sessions[0].remainingMs, 60_000);
  schedule.resumeStage();
  assert.equal(schedule.snapshot().sessions[0].endsAt, 101_000);
  now.value = 101_000;
  assert.equal(teamMatchWindow(teamMatchContext(schedule.snapshot(), match.home.team.id), 'knockout', true, now.value), null);
  schedule.endStage();
  assert.equal(schedule.snapshot().sessions[0].endsAt, 101_000);
  assert.throws(() => schedule.endStage(), /No active stage/);
  assert.deepEqual(schedule.snapshot().results, {});
  assert.throws(() => schedule.startStage(1, { countdownSeconds: 10, durationSeconds: 60, challengeIds: ['case'] }, [{ id: 'case', status: 'published' }]), /Confirm all results/);
  for (const id of TOURNAMENT_STAGES[0].matches) schedule.confirmResult(id, [3, 1]);
  assert.ok(Number.isFinite(schedule.snapshot().confirmedAt[match.id]));
  assert.equal(schedule.snapshot().sessions.length, 1); // never auto-start the next stage
  schedule.configureStage(1, { durationMinutes: 1 });
  schedule.startStage(1, { countdownSeconds: 10, durationSeconds: 60, challengeIds: ['case'] }, [{ id: 'case', status: 'published' }]);
  assert.equal(schedule.snapshot().sessions.length, 2);
  assert.equal(competition.snapshot().phase, 'knockout');
});

test('accepted pre-deadline knockout verdict settles once after expiry and blocks result confirmation', () => {
  const { now, schedule, competition, match } = setup();
  now.value = 11_100;
  const request = { id: 'stage-request', teamId: match.home.team.id, challengeId: 'case', phase: 'knockout', matchId: match.id };
  competition.acceptSubmission(request);
  now.value = 71_000;
  assert.throws(() => competition.acceptSubmission({ ...request, id: 'late' }), /closed/);
  schedule.endStage();
  assert.throws(() => schedule.confirmResult(match.id, [3, 1]), /pending stage submissions/);
  const verdict = { ...request, verdict: 'accepted', scoring };
  const result = competition.finishSubmission(request.id, verdict);
  assert.equal(result.amount, 100);
  assert.deepEqual(competition.finishSubmission(request.id, verdict), result);
  assert.equal(competition.snapshot().submissions.length, 1);
  assert.equal(competition.snapshot().teams.find((team) => team.id === request.teamId).points, 100);
  assert.throws(() => competition.recordVerdict({ ...verdict, requestId: null }), /closed/);
  schedule.confirmResult(match.id, [3, 1]);
  assert.equal(schedule.snapshot().results[match.id][0], 3);
  competition.resetCompetition();
  assert.equal(competition.snapshot().pendingSubmissions.length, 0);
  assert.equal(competition.snapshot().submissions.length, 0);
});

test('manual End Stage closes access before deadline without erasing results', () => {
  const { now, schedule, competition, match } = setup();
  now.value = 12_000;
  schedule.endStage();
  assert.equal(schedule.snapshot().sessions[0].endsAt, 12_000);
  assert.throws(() => competition.acceptSubmission({ id: 'late', teamId: match.home.team.id, challengeId: 'case', phase: 'knockout', matchId: match.id }), /closed/);
  schedule.confirmResult(match.id, [3, 1]);
});
