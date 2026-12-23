import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assignedStageChallenges, createTournamentSchedule, TOURNAMENT_STAGES } from '../frontend/src/features/admin/tournament/tournamentSchedule.js';
import { teams } from '../frontend/src/features/bracket/previewData.js';
import { createCompetitionMock } from '../frontend/src/features/admin/competition/competitionMock.js';
import { confirmedSeeds } from '../frontend/src/features/admin/tournament/tournamentDemo.js';

test('seven stages preserve all approved matches and enforce shared timing and confirmed dependencies', () => {
  let time = 1000;
  const mock = createTournamentSchedule({ now: () => time });
  const challenges = [{ id: 'C1', status: 'published' }, { id: 'C2', status: 'draft' }];
  assert.deepEqual(TOURNAMENT_STAGES.map((stage) => stage.matches.length), [8, 8, 6, 2, 2, 1, 1]);
  assert.equal(new Set(TOURNAMENT_STAGES.flatMap((stage) => stage.matches)).size, 28);
  mock.seed(teams);
  assert.throws(() => mock.startStage(1, {}, challenges), /order/);
  assert.throws(() => mock.startStage(0, { countdownSeconds: 1, durationSeconds: 1, challengeIds: ['C2'] }, challenges), /published/);
  assert.throws(() => mock.launchCeremony(), /placements/);
  for (let index = 0; index < 7; index++) {
    const config = { countdownSeconds: 5, durationSeconds: 10, challengeIds: ['C1'] };
    mock.startStage(index, config, challenges);
    const snapshot = mock.snapshot();
    const session = snapshot.sessions[index];
    assert.deepEqual(session.challengeIds, ['C1']);
    assert.equal(session.matchStart, time + 5000);
    assert.equal(session.endsAt, time + 15000);
    assert.throws(() => mock.confirmResult(TOURNAMENT_STAGES[index].matches[0], [2, 1]), /timer/);
    time += 15000;
    for (const [position, id] of TOURNAMENT_STAGES[index].matches.entries()) {
      if (position === 0 && index < 6) assert.throws(() => mock.startStage(index + 1, config, challenges), /previous stage/);
      mock.confirmResult(id, [2, 1]);
      assert.throws(() => mock.confirmResult(id, [2, 1]), /already confirmed/);
    }
    if (index === 5) {
      assert.ok(mock.snapshot().bracket.placements[2]);
      assert.throws(() => mock.launchCeremony(), /placements/);
    }
  }
  const final = mock.snapshot();
  assert.equal(final.bracket.placements[0].id, final.bracket.winnersFinal.qualified.id);
  assert.equal(final.bracket.placements[1].id, final.bracket.winnersFinal.loser.id);
  assert.equal(final.bracket.placements[2].id, final.bracket.losersFinal.qualified.id);
  mock.launchCeremony();
  assert.equal(mock.snapshot().ceremony, true);
});

test('central competition controls configured stage timing independently of playback', () => {
  let time = 0;
  const schedule = createTournamentSchedule({ now: () => time });
  const mock = createCompetitionMock({ now: () => time, demoTournament: schedule });
  const challenges = [{ id: 'C1', status: 'published', phase: 'knockout', tournamentStage: 0 }];
  schedule.seed(teams);
  schedule.configureStage(0, { durationMinutes: 1, challengeIds: ['C1'] }, challenges);
  mock.transition('openWaiting');
  mock.transition('playOpening');
  assert.throws(() => mock.transition('startPhaseOne'), /not available/);
  mock.transition('completeOpening');
  mock.transition('startPhaseOne'); mock.transition('endPhaseOne'); mock.transition('beginKnockout');
  assert.equal(schedule.snapshot().sessions.length, 0);
  mock.startTournamentStage(challenges);
  assert.equal(mock.snapshot().tournament.sessions[0].endsAt, 60000);
  time = 10000; mock.pauseTournamentStage(); time = 30000;
  assert.throws(() => schedule.confirmResult('W1', [1, 0]), /timer/);
  mock.resumeTournamentStage();
  assert.equal(schedule.snapshot().sessions[0].endsAt, 80000);
  mock.endTournamentStage();
  schedule.confirmResult('W1', [1, 0]);
  assert.throws(() => mock.startTournamentStage(challenges), /Configure|previous stage/);
});

test('shared bracket derives seeds from confirmed eligible rankings without arbitrary tie resolution', () => {
  const roster = teams.map((team) => ({ ...team, account: 'Enabled' }));
  const rankings = roster.map((team, index) => ({ teamId: team.id, rank: index + 1, points: 1000 - index }));
  assert.equal(confirmedSeeds({ confirmedPhaseOneRankings: rankings }, roster.slice(0, 7)).length, 0);
  const seeds = confirmedSeeds({ confirmedPhaseOneRankings: rankings }, roster);
  const schedule = createTournamentSchedule();
  schedule.seed(seeds);
  assert.equal(schedule.snapshot().bracket.upper[0].matches[0].home.team.id, roster[0].id);
  assert.equal(schedule.snapshot().bracket.upper[0].matches[0].away.team.id, roster[15].id);
  rankings[1].points = rankings[0].points;
  assert.equal(confirmedSeeds({ confirmedPhaseOneRankings: rankings }, roster).length, 0);
});

test('tournament configuration and confirmed results persist and reject stale changes', () => {
  const entries = new Map();
  const storage = { getItem: (key) => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value) };
  let time = 0;
  const options = { storage, now: () => time };
  const first = createTournamentSchedule(options);
  const second = createTournamentSchedule(options);
  const challenges = [{ id: 'C1', status: 'published' }];
  first.seed(teams);
  assert.throws(() => second.configureStage(0, { durationMinutes: 1, challengeIds: ['C1'] }, challenges), /another tab/);
  first.configureStage(0, { durationMinutes: 1, challengeIds: ['C1'] }, challenges);
  first.startStage(0, { countdownSeconds: 0, durationSeconds: 60, challengeIds: ['C1'] }, challenges);
  time = 60000;
  first.confirmResult('W1', [2, 1]);
  second.refresh();
  assert.equal(second.snapshot().configs[0].durationMinutes, 1);
  assert.deepEqual(second.snapshot().results.W1, [2, 1]);
  assert.equal(createTournamentSchedule(options).snapshot().bracket.upper[1].matches[0].home.team.id, teams[0].id);
});

test('tournament storage failure rolls back the attempted change', () => {
  const storage = { getItem: () => null, setItem: () => { throw new Error('storage denied'); } };
  const schedule = createTournamentSchedule({ storage });
  assert.throws(() => schedule.seed(teams), /storage denied/);
  assert.equal(schedule.snapshot().teams.length, 0);
});

test('published challenge records own stage assignments while legacy IDs remain readable', () => {
  const legacy = { durationMinutes: 3, challengeIds: ['old', 'reassigned'] };
  const challenges = [
    { id: 'old', status: 'published' },
    { id: 'reassigned', status: 'published', phase: 'knockout', tournamentStage: 1 },
    { id: 'new', status: 'published', phase: 'knockout', tournamentStage: 0 },
    { id: 'draft', status: 'draft', phase: 'knockout', tournamentStage: 0 },
    { id: 'wave', status: 'published', phase: 'phase-one', wave: 'Wave 1' },
  ];
  assert.deepEqual(assignedStageChallenges(0, challenges, legacy).map((item) => item.id), ['old', 'new']);
  assert.deepEqual(assignedStageChallenges(1, challenges, null).map((item) => item.id), ['reassigned']);
  const storage = { getItem: () => JSON.stringify({ teams: [], results: {}, sessions: [], configs: [legacy, ...Array(6).fill(null)], ceremony: false }), setItem: () => {} };
  const schedule = createTournamentSchedule({ storage });
  schedule.configureStage(0, { durationMinutes: 9 });
  assert.deepEqual(schedule.snapshot().configs[0], { durationMinutes: 9, challengeIds: ['old', 'reassigned'] });
});
