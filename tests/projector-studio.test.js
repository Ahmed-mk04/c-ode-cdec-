import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCompetitionMock } from '../frontend/src/features/admin/competition/competitionMock.js';
import { createTournamentSchedule, TOURNAMENT_STAGES } from '../frontend/src/features/admin/tournament/tournamentSchedule.js';
import { teams } from '../frontend/src/features/bracket/previewData.js';

const challenges = [{ id: 'C1', status: 'published' }];

const reachKnockout = (mock) => {
  mock.transition('startPhaseOne');
  mock.transition('endPhaseOne');
  mock.transition('beginKnockout');
};

test('projector program is isolated from timers and ceremony requires confirmed placements', () => {
  let time = 0;
  const tournament = createTournamentSchedule({ now: () => time });
  const mock = createCompetitionMock({ now: () => time, demoTournament: tournament });
  tournament.seed(teams);
  mock.showProjectorScene('rankings');
  assert.equal(mock.snapshot().presentation.program, 'rankings');
  assert.equal(mock.snapshot().presentation.ready, true);
  assert.throws(() => mock.setPresentationReady(true), /No ceremony/);
  assert.equal(mock.snapshot().tournament.sessions.length, 0);
  mock.setProjectorBlack(true);
  assert.equal(mock.snapshot().presentation.black, true);
  mock.setProjectorBlack(false);
  assert.equal(mock.snapshot().presentation.program, 'rankings');
  assert.throws(() => mock.showProjectorScene('championship'), /placements/);
  assert.throws(() => mock.showProjectorScene('victory', 'W1'), /confirmed/);
  for (let index = 0; index < 7; index++) {
    tournament.startStage(index, { countdownSeconds: 0, durationSeconds: 1, challengeIds: ['C1'] }, challenges);
    time += 1000;
    for (const id of TOURNAMENT_STAGES[index].matches) tournament.confirmResult(id, [1, 0]);
  }
  const sessions = tournament.snapshot().sessions;
  mock.showProjectorScene('championship');
  assert.equal(mock.snapshot().presentation.program, 'championship');
  assert.equal(mock.snapshot().presentation.ceremonyStage, 'opening');
  assert.equal(mock.snapshot().presentation.ready, false);
  assert.equal(mock.snapshot().presentation.completed, false);
  assert.throws(() => mock.advanceCeremony(), /finish before advancing/);
  assert.throws(() => mock.showProjectorScene('closing'), /Advance the ceremony in order/);
  assert.throws(() => mock.showProjectorScene('podium'), /Advance the ceremony in order/);
  mock.setPresentationReady(true);
  mock.setProjectorBlack(true);
  assert.throws(() => mock.advanceCeremony(), /Restore the projector screen/);
  mock.setProjectorBlack(false);
  mock.advanceCeremony();
  assert.equal(mock.snapshot().presentation.ceremonyStage, 'third');
  assert.equal(mock.snapshot().presentation.ready, false);
  assert.equal(mock.snapshot().presentation.program, 'championship');
  mock.showProjectorScene('championship');
  assert.equal(mock.snapshot().presentation.ready, false);
  assert.equal(mock.snapshot().presentation.ceremonyStage, 'third');
  for (const [expected, program] of [['second', 'championship'], ['champion', 'championship'], ['podium', 'podium'], ['closing', 'closing']]) {
    mock.setPresentationReady(true);
    mock.advanceCeremony();
    assert.equal(mock.snapshot().presentation.ceremonyStage, expected);
    assert.equal(mock.snapshot().presentation.program, program);
    assert.equal(mock.snapshot().presentation.ready, false);
  }
  assert.equal(mock.snapshot().presentation.completed, true);
  assert.throws(() => mock.advanceCeremony(), /further/);
  assert.deepEqual(tournament.snapshot().sessions, sessions);
});

test('studio replays do not restart competition timing', () => {
  let time = 5000;
  const tournament = createTournamentSchedule({ now: () => time });
  const mock = createCompetitionMock({ now: () => time, demoTournament: tournament });
  tournament.seed(teams);
  tournament.configureStage(0, { durationMinutes: 1, challengeIds: ['C1'] }, challenges);
  reachKnockout(mock);
  assert.throws(() => mock.showProjectorScene('vs', 'W9'), /current synchronized stage/);
  assert.throws(() => mock.showProjectorScene('victory', 'W1'), /confirmed/);
  mock.showProjectorScene('vs', 'W1');
  assert.equal(mock.snapshot().presentation.kind, 'vs');
  assert.equal(mock.snapshot().presentation.stageIndex, 0);
  assert.equal(mock.snapshot().presentation.matchId, 'W1');
  mock.completePresentation();
  mock.present('countdown');
  mock.completePresentation();
  assert.equal(mock.snapshot().presentation.kind, 'countdown');
  assert.equal(mock.snapshot().presentation.stageIndex, 0);
  mock.showProjectorScene('vs', 'W2');
  assert.equal(mock.snapshot().presentation.program, 'vs');
  assert.equal(mock.snapshot().presentation.matchId, 'W2');
  assert.equal(mock.snapshot().presentation.kind, 'countdown');
  assert.equal(mock.snapshot().presentation.completed, true);
  assert.equal(tournament.snapshot().sessions.length, 0);
  mock.startTournamentStage(challenges.map((challenge) => ({ ...challenge, phase: 'knockout', tournamentStage: 0 })));
  const started = tournament.snapshot().sessions[0];
  assert.equal(started.endsAt, time + 60000);
  assert.equal(mock.snapshot().presentation.kind, null);
  tournament.configureStage(1, { durationMinutes: 1, challengeIds: ['C1'] }, challenges);
  mock.showProjectorScene('vs', 'W2');
  assert.equal(mock.snapshot().presentation.program, 'vs');
  assert.equal(mock.snapshot().presentation.kind, null);
  assert.deepEqual(tournament.snapshot().sessions[0], started);
  assert.throws(() => mock.startTournamentStage(challenges), /previous stage/);
  assert.throws(() => mock.showProjectorScene('vs', 'W9'), /current synchronized stage/);
  time += 60000;
  tournament.confirmResult('W1', [2, 1]);
  mock.showProjectorScene('victory', 'W1');
  assert.equal(mock.snapshot().presentation.program, 'victory');
  assert.equal(mock.snapshot().presentation.matchId, 'W1');
  assert.throws(() => mock.showProjectorScene('victory', 'W2'), /confirmed/);
  assert.equal(tournament.snapshot().sessions[0].endsAt, started.endsAt);
  for (const id of TOURNAMENT_STAGES[0].matches.filter((id) => id !== 'W1')) tournament.confirmResult(id, [1, 0]);
  tournament.configureStage(1, { durationMinutes: 1, challengeIds: ['C1'] }, challenges);
  mock.showProjectorScene('vs', 'W9');
  assert.equal(mock.snapshot().presentation.kind, 'vs');
  assert.equal(mock.snapshot().presentation.stageIndex, 1);
  assert.equal(tournament.snapshot().sessions.length, 1);
});

test('projector opening is independent of the competition phase', () => {
  const mock = createCompetitionMock({ demoTournament: createTournamentSchedule() });
  mock.showProjectorScene('opening');
  assert.equal(mock.snapshot().phase, 'preparation');
  assert.equal(mock.snapshot().presentation.program, 'opening');
  assert.equal(mock.snapshot().presentation.ready, true);
  const sequence = mock.snapshot().presentation.sequence;
  mock.showProjectorScene('opening');
  assert.equal(mock.snapshot().presentation.sequence, sequence + 1);
  mock.transition('startPhaseOne');
  assert.equal(mock.snapshot().phase, 'phase-one');
});
