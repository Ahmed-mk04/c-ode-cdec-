import test from 'node:test';
import assert from 'node:assert/strict';
import { officialPhaseOneOrder, rankActiveTeams, phaseOneCriteria } from '../frontend/src/features/leaderboard-c-ode/sharedStandings.js';
import { confirmedSeeds } from '../frontend/src/features/admin/tournament/tournamentDemo.js';
import { createCompetitionMock } from '../frontend/src/features/admin/competition/competitionMock.js';
import { createTournamentSchedule } from '../frontend/src/features/admin/tournament/tournamentSchedule.js';

const team = (id, points = 0) => ({ id, name: id, points, solved: 0, active: true, account: 'Enabled' });
const submission = (teamId, challengeId, verdict, time) => ({
  teamId, challengeId, verdict, phase: 'phase-one', time: new Date(time).toISOString(),
});
const ids = (order) => order.map((entry) => entry.teamId);

test('higher points decide first regardless of other criteria', () => {
  assert.deepEqual(ids(officialPhaseOneOrder([team('A', 9), team('B', 10)], [submission('A', 'c', 'accepted', 1000)], () => .5).order), ['B', 'A']);
});
test('distinct solves decide equal points; repeated accepts do not count twice', () => {
  const records = [submission('A', 'c1', 'accepted', 1000), submission('A', 'c1', 'accepted', 2000),
    submission('B', 'c1', 'accepted', 1000), submission('B', 'c2', 'accepted', 3000)];
  assert.equal(phaseOneCriteria([team('A'), team('B')], records).get('A').solved, 1);
  assert.deepEqual(ids(officialPhaseOneOrder([team('A'), team('B')], records).order), ['B', 'A']);
});
test('fewer official incorrect submissions decide remaining ties; free Run and internal errors do not count', () => {
  const records = [submission('A', 'c', 'wrong-answer', 1000), submission('A', 'c', 'internal-error', 2000),
    { ...submission('B', 'c', 'wrong-answer', 1000), practice: true }, submission('B', 'c', 'accepted', 2000),
    submission('A', 'c', 'accepted', 2000)];
  assert.equal(phaseOneCriteria([team('A'), team('B')], records).get('B').incorrect, 0);
  assert.deepEqual(ids(officialPhaseOneOrder([team('A'), team('B')], records).order), ['B', 'A']);
});
test('earlier last acceptance decides the fourth criterion, missing timestamps draw when otherwise equal', () => {
  const records = [submission('A', 'c', 'accepted', 1000), submission('A', 'c', 'accepted', 3000),
    submission('B', 'c', 'accepted', 2000)];
  assert.deepEqual(ids(officialPhaseOneOrder([team('A'), team('B')], records).order), ['B', 'A']);
  const tied = officialPhaseOneOrder([team('A'), team('B')], [], () => 0);
  assert.equal(tied.draws.length, 1);
  assert.deepEqual(ids(tied.order), ['B', 'A']);
});
test('all-zero provisional ties share a rank; confirmation draws once, persists and seeds all 16', () => {
  const roster = Array.from({ length: 16 }, (_, index) => team(`T${index + 1}`));
  const memory = new Map();
  const storage = { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
  let draws = 0;
  const random = () => { draws++; return 0; };
  const schedule = createTournamentSchedule({ storage });
  const create = () => createCompetitionMock({ teams: roster, storage, tournament: schedule, random });
  const admin = create();
  assert.equal(new Set(rankActiveTeams(admin.snapshot().teams, admin.snapshot()).map((entry) => entry.rank)).size, 1);
  assert.equal(confirmedSeeds(admin.snapshot(), roster).length, 0);
  admin.transition('startPhaseOne');
  admin.transition('endPhaseOne');
  admin.confirmPhaseOneRankings();
  const confirmed = create().snapshot();
  assert.equal(confirmed.confirmedPhaseOneRankings.length, 16);
  assert.equal(draws, 15);
  assert.equal(confirmed.phaseOneDraws.length, 1);
  assert.equal(confirmed.activity.some((entry) => entry.action === 'Official Phase One draw'), true);
  assert.deepEqual(rankActiveTeams(confirmed.teams, confirmed, roster).map((entry) => entry.id), ids(confirmed.confirmedPhaseOneRankings));
  assert.equal(confirmedSeeds(confirmed, roster).length, 16);
  schedule.seed(confirmedSeeds(confirmed, roster));
  assert.equal(schedule.snapshot().bracket.upper[0].matches[0].home.team.id, confirmed.confirmedPhaseOneRankings[0].teamId);
  assert.equal(schedule.snapshot().bracket.upper[0].matches[0].away.team.id, confirmed.confirmedPhaseOneRankings[15].teamId);
  assert.throws(() => admin.confirmPhaseOneRankings(), /already confirmed/);
  assert.equal(draws, 15);
  admin.resetCompetition();
  assert.equal(create().snapshot().confirmedPhaseOneRankings, null);
  assert.deepEqual(create().snapshot().phaseOneDraws, []);
});
test('legacy confirmation requires explicit re-confirmation and cannot reorder a generated bracket', () => {
  const roster = Array.from({ length: 16 }, (_, index) => team(`T${index + 1}`));
  const memory = new Map();
  const storage = { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
  const schedule = createTournamentSchedule({ storage });
  const admin = createCompetitionMock({ teams: roster, storage, tournament: schedule, random: () => 0 });
  admin.transition('startPhaseOne');
  admin.transition('endPhaseOne');
  const old = roster.map((entry, index) => ({ teamId: entry.id, rank: index + 1, points: 0, solved: 0 }));
  const scores = JSON.parse(storage.getItem('code-competition-scores-v1') || JSON.stringify({
    teams: admin.snapshot().teams, transactions: [], submissions: [], activity: [], serial: 0,
  }));
  storage.setItem('code-competition-scores-v1', JSON.stringify({ ...scores, confirmedPhaseOneRankings: old }));
  admin.refreshScores();
  assert.equal(confirmedSeeds(admin.snapshot(), roster).length, 0);
  assert.deepEqual(admin.snapshot().confirmedPhaseOneRankings, old);
  admin.confirmPhaseOneRankings({ reconfirmLegacy: true });
  assert.equal(confirmedSeeds(admin.snapshot(), roster).length, 16);
  schedule.seed(confirmedSeeds(admin.snapshot(), roster));
  assert.throws(() => admin.confirmPhaseOneRankings({ reconfirmLegacy: true }), /already confirmed/);
});
