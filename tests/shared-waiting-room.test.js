import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDoubleElimination } from '../frontend/src/features/bracket/doubleElimination.js';
import { createCompetitionMock, participantMusicAllowed } from '../frontend/src/features/admin/competition/competitionMock.js';
import { createTournamentSchedule } from '../frontend/src/features/admin/tournament/tournamentSchedule.js';
import { buildSharedArenaWaves } from '../frontend/src/features/arena-editor/sharedArenaData.js';
import { matchPresentation, sharedWaitingData } from '../frontend/src/features/waiting-room/sharedWaitingData.js';
import { competitionClock } from '../frontend/src/features/admin/competition/competitionClock.js';

const teams = Array.from({ length: 16 }, (_, i) => ({ id: `T${i + 1}`, name: `Mock Team ${i + 1}`, account: 'Enabled' }));
const competition = { phase: 'knockout', announcement: 'Match assignment ready', teams, waves: [] };
const challenge = { id: 'case-4', title: 'Stage four', status: 'published', phase: 'knockout', tournamentStage: 3 };

test('Shared match introductions and eligibility target only assigned teams and respect the shared clock', () => {
  const results = Object.fromEntries([
    ...Array.from({ length: 14 }, (_, i) => [`W${i + 1}`, [3, 1]]),
    ...Array.from({ length: 8 }, (_, i) => [`L${i + 1}`, [3, 1]]),
  ]);
  const bracket = buildDoubleElimination(teams, results);
  const match = bracket.lower[2].matches[0];
  const eliminated = bracket.lower[0].matches[0].loser;
  const session = { index: 3, status: 'running', countdownSeconds: 10, countdownStartedAt: 1_000, matchStart: 11_000, endsAt: 60_000, challengeIds: [challenge.id] };
  const tournament = { teams, bracket, sessions: [session] };
  const data = (team, now) => ({ competition, tournament, team, roster: teams, practice: true, now });
  const participant = match.home.team;
  assert.equal(matchPresentation(data(participant, 4_000)).match.id, match.id);
  assert.equal(matchPresentation(data(participant, 9_000)).start, 1_000);
  assert.equal(matchPresentation(data(participant, 11_000)), null);
  assert.equal(matchPresentation(data(teams[0], 4_000)), null);
  assert.equal(matchPresentation(data(eliminated, 4_000)), null);
  assert.equal(sharedWaitingData(data(teams[0], 4_000)).context.items[1].value, 'Awaiting Final');
  assert.equal(sharedWaitingData(data(eliminated, 4_000)).state, 'ELIMINATED');
  assert.equal(sharedWaitingData(data(eliminated, 4_000)).permissions.accessPractice, true);
  assert.equal(sharedWaitingData(data(participant, 4_000)).permissions.runOfficialCode, false);
  assert.equal(sharedWaitingData(data(participant, 11_000)).permissions.submitOfficialSolutions, true);
  session.status = 'paused';
  assert.equal(sharedWaitingData(data(participant, 12_000)).state, 'COMPETITION_PAUSED');
  assert.equal(sharedWaitingData(data(participant, 12_000)).permissions.runOfficialCode, false);
  assert.equal(sharedWaitingData(data(teams[0], 12_000)).permissions.viewRankings, true);
  assert.deepEqual(buildSharedArenaWaves({ records: [challenge], competition, tournament, teamId: teams[0].id, teamEnabled: true }), []);
  assert.equal(sharedWaitingData(data(participant, 12_000)).announcement, competition.announcement);
});

test('Shared result presentation uses its persisted confirmation time and never labels an upper-bracket loss elimination', () => {
  let now = 0;
  const schedule = createTournamentSchedule({ now: () => now });
  schedule.seed(teams);
  schedule.startStage(0, { countdownSeconds: 1, durationSeconds: 1, challengeIds: [challenge.id] }, [challenge]);
  now = 2000;
  schedule.confirmResult('W1', [2, 1]);
  const tournament = schedule.snapshot();
  const base = { competition, tournament, team: teams[15] };
  const result = matchPresentation({ ...base, now });
  assert.equal(result.type, 'result');
  assert.equal(result.start, 2000);
  assert.equal(result.eliminated, false);
  assert.equal(matchPresentation({ ...base, team: teams[1], now }), null);
  assert.equal(matchPresentation({ ...base, now: 12_000 }), null);
});

test('Competition announcements synchronize through the existing persisted competition context', () => {
  const data = new Map();
  const storage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const control = createCompetitionMock({ storage });
  const waiting = createCompetitionMock({ storage });
  control.announce('  Inspect the match assignment.  ');
  waiting.refreshScores();
  assert.equal(waiting.snapshot().announcement, 'Inspect the match assignment.');
  assert.equal(createCompetitionMock({ storage }).snapshot().announcement, waiting.snapshot().announcement);
});

test('Competition Control gives a shared stage one persisted countdown before eligibility opens', () => {
  let now = 1_000;
  const data = new Map();
  const storage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const createSchedule = () => createTournamentSchedule({ storage, now: () => now });
  const schedule = createSchedule();
  schedule.seed(teams);
  schedule.configureStage(0, { durationMinutes: 1 });
  const control = createCompetitionMock({ tournament: schedule, tournamentMode: 'shared', now: () => now });
  for (const action of ['openWaiting', 'playOpening', 'completeOpening', 'startPhaseOne', 'endPhaseOne', 'beginKnockout']) control.transition(action);
  control.startTournamentStage([{ ...challenge, tournamentStage: 0 }]);
  const start = schedule.snapshot().sessions[0];
  assert.equal(start.matchStart, 11_000);
  assert.equal(start.endsAt, 71_000);
  now = 6_000;
  assert.deepEqual(createSchedule().snapshot().sessions[0], start);
});

test('Participant opening, music and practice persist without resetting competition records', () => {
  let now = 1;
  const data = new Map();
  const storage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const create = () => createCompetitionMock({ storage, tournamentMode: 'shared', now: () => now });
  const control = create();
  control.addWave('Preserved');
  control.transition('openWaiting');
  control.transition('playOpening', { participantOpening: true });
  assert.equal(create().snapshot().participantOpeningAt, now);
  assert.throws(() => control.transition('startPhaseOne'), /not available/);
  control.transition('returnToWaiting');
  assert.equal(create().snapshot().waves[0].name, 'Preserved');
  control.transition('playOpening', { participantOpening: true });
  now += 10_000;
  control.transition('startPhaseOne');
  assert.throws(() => control.transition('returnToWaiting'), /not available/);
  control.setParticipantMusicMuted(false);
  control.setPracticeEnabled(true);
  assert.equal(create().snapshot().practiceEnabled, true);
  assert.equal(participantMusicAllowed(create().snapshot(), { musicMuted: true }), false);
  assert.equal(participantMusicAllowed(create().snapshot(), { musicMuted: false }), true);
  control.transition('endPhaseOne');
  control.transition('beginKnockout');
  assert.throws(() => control.transition('endCompetition'), /Confirm all tournament results/);
});

test('Unified Competition Control pauses, resumes and ends the shared bracket stage on one timer', () => {
  let time = 1_000;
  const schedule = createTournamentSchedule({ now: () => time });
  schedule.seed(teams);
  schedule.configureStage(0, { durationMinutes: 1 });
  const control = createCompetitionMock({ tournament: schedule, tournamentMode: 'shared', now: () => time });
  control.transition('openWaiting');
  control.transition('playOpening', { participantOpening: true });
  time = 11_000;
  for (const action of ['startPhaseOne', 'endPhaseOne', 'beginKnockout']) control.transition(action);
  control.startTournamentStage([{ ...challenge, tournamentStage: 0 }], true);
  assert.equal(schedule.snapshot().sessions[0].matchStart, 21_000);
  assert.equal(schedule.snapshot().sessions[0].endsAt, 81_000);
  time = 21_000;
  control.pauseTournamentStage(true);
  assert.equal(competitionClock(control.snapshot(), time, schedule.snapshot()).paused, true);
  time = 41_000;
  control.resumeTournamentStage(true);
  assert.equal(schedule.snapshot().sessions[0].endsAt, 101_000);
  control.endTournamentStage(true);
  assert.equal(schedule.snapshot().sessions[0].status, 'ended');
  assert.throws(() => control.transition('endCompetition', { shared: true }), /Confirm all tournament results/);
});
