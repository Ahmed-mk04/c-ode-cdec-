import test from 'node:test';
import assert from 'node:assert/strict';
import { createCompetitionMock } from '../frontend/src/features/admin/competition/competitionMock.js';
import { createTournamentSchedule } from '../frontend/src/features/admin/tournament/tournamentSchedule.js';
import { confirmedSeeds } from '../frontend/src/features/admin/tournament/tournamentDemo.js';
import { OFFICIAL_RANKING_VERSION } from '../frontend/src/features/leaderboard-c-ode/sharedStandings.js';

test('an enabled team with no score record is restored before ranking confirmation and bracket seeding', () => {
  const teams = Array.from({ length: 16 }, (_, index) => ({
    id: `TM-${index + 1}`, name: `Team ${index + 1}`, account: 'Enabled',
  }));
  const storage = new Map();
  const store = { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
  const partial = teams.slice(0, 15).map((team) => ({
    id: team.id, name: team.name, active: true, points: 0, solved: 0, submissions: 0, penalties: 0,
  }));
  storage.set('code-competition-scores-v1', JSON.stringify({
    teams: partial, transactions: [], submissions: [], pendingSubmissions: [],
    activity: [], firstAccepted: {}, awarded: {}, serial: 0,
    confirmedPhaseOneRankings: partial.map((team, index) => ({
      teamId: team.id, rank: index + 1, points: 0, solved: 0, incorrect: 0,
      lastAcceptedAt: null, rankingVersion: OFFICIAL_RANKING_VERSION,
    })),
  }));
  const schedule = createTournamentSchedule({ storage: store });
  const adapter = createCompetitionMock({
    teams, storage: store, tournament: schedule,
    getEligibleTeamIds: () => teams.map((team) => team.id),
  });
  adapter.syncTeams(teams);
  adapter.refreshScores();
  assert.equal(adapter.snapshot().teams.length, 16);
  assert.equal(adapter.snapshot().confirmedPhaseOneRankings.length, 15);
  adapter.transition('startPhaseOne');
  adapter.transition('endPhaseOne');
  adapter.confirmPhaseOneRankings({ reconfirmLegacy: true });
  const state = adapter.snapshot();
  assert.equal(state.confirmedPhaseOneRankings.length, 16);
  assert.ok(state.confirmedPhaseOneRankings.some((entry) => entry.teamId === 'TM-16'));
  assert.equal(confirmedSeeds(state, teams).length, 16);
});
