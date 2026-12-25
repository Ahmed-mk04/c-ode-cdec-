import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTournamentSchedule } from '../frontend/src/features/admin/tournament/tournamentSchedule.js';
import { createCompetitionMock } from '../frontend/src/features/admin/competition/competitionMock.js';
import { competitionClock } from '../frontend/src/features/admin/competition/competitionClock.js';
import { teamMatchContext, teamMatchWindow } from '../frontend/src/features/admin/tournament/teamMatchContext.js';
import { matchPresentation } from '../frontend/src/features/waiting-room/sharedWaitingData.js';
import { teams } from '../frontend/src/features/bracket/previewData.js';

const challenges = [{ id: 'C1', status: 'published', phase: 'knockout', tournamentStage: 0 }];

test('pausing the VS intro freezes the countdown and never opens the match early', () => {
  let time = 100000;
  const schedule = createTournamentSchedule({ now: () => time });
  schedule.seed(teams);
  schedule.startStage(0, { countdownSeconds: 10, durationSeconds: 60, challengeIds: ['C1'] }, challenges);
  const team = { id: teams[0].id, account: 'Enabled' };
  const window = () => teamMatchWindow(teamMatchContext(schedule.snapshot(), team.id), 'knockout', true, time);
  const intro = () => matchPresentation({ competition: { phase: 'knockout' }, tournament: schedule.snapshot(), team, now: time });

  time += 4000;
  assert.equal(window(), 'intro');
  schedule.pauseStage();
  assert.throws(() => schedule.pauseStage(), /No running stage/);
  time += 300000;
  assert.equal(window(), 'paused');
  assert.throws(() => schedule.endStage(), /No active stage/);
  assert.deepEqual(competitionClock({ phase: 'knockout' }, time, schedule.snapshot()), { durationMs: 10000, remainingMs: 6000, paused: true });

  schedule.resumeStage();
  assert.equal(window(), 'intro');
  // Four seconds had already been shown; the shared intro resumes there.
  assert.equal(time - intro().start, 4000);
  assert.equal(intro().duration, 10000);
  time += 5999;
  assert.equal(window(), 'intro');
  time += 1;
  assert.equal(window(), 'running');
  assert.equal(schedule.snapshot().sessions[0].endsAt, time + 60000);
  assert.equal(schedule.snapshot().sessions[0].introRemainingMs, undefined);

  time += 20000;
  schedule.pauseStage(); time += 5000; schedule.resumeStage();
  assert.equal(schedule.snapshot().sessions[0].endsAt, time + 40000);
});

function phaseOne() {
  const clock = { time: 1_000_000 };
  const roster = ['A', 'B'].map((id) => ({ id, name: id, account: 'Enabled' }));
  const mock = createCompetitionMock({ teams: roster, now: () => clock.time });
  mock.transition('startPhaseOne');
  const scoring = { initialPoints: 100, decayInterval: 60, decayAmount: 10, minimumPoints: 10, wrongPenalty: 5 };
  const accept = (id, teamId) => {
    const request = { id, teamId, challengeId: 'C', phase: 'phase-one', at: clock.time, code: 'x', language: 'python' };
    mock.acceptSubmission(request);
    return () => mock.finishSubmission(id, { ...request, verdict: 'accepted', scoring }).amount;
  };
  return { clock, mock, accept };
}

test('only pauses after the first acceptance delay the decay', () => {
  const { clock, mock, accept } = phaseOne();
  mock.transition('pause'); clock.time += 600000; mock.transition('resume');
  assert.equal(accept('first', 'A')(), 100);
  clock.time += 120000;
  assert.equal(accept('second', 'B')(), 80);
});

test('a pause that starts after acceptance does not change that award', () => {
  const { clock, mock, accept } = phaseOne();
  accept('first', 'A')();
  clock.time += 60000;
  mock.transition('pause'); clock.time += 60000; mock.transition('resume');
  clock.time += 60000;
  const settle = accept('second', 'B');
  clock.time += 1000;
  mock.transition('pause'); clock.time += 600000;
  // Two running minutes since the first acceptance, even if judged much later.
  mock.transition('endPhaseOne');
  assert.equal(settle(), 80);
});
