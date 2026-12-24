import test from 'node:test';
import assert from 'node:assert/strict';
import { createTournamentSchedule } from '../frontend/src/features/admin/tournament/tournamentSchedule.js';
import { teamVSIntro, markTeamVSSeen } from '../frontend/src/features/waiting-room/teamVSIntro.js';
import { sharedWaitingData } from '../frontend/src/features/waiting-room/sharedWaitingData.js';

test('VS is assigned only to active bracket opponents and never replays after reconnect', () => {
  let now = 1000;
  const teams = Array.from({ length: 16 }, (_, i) => ({ id: `T${i + 1}`, name: `Team ${i + 1}`, account: 'Enabled' }));
  const schedule = createTournamentSchedule({ now: () => now });
  schedule.seed(teams);
  schedule.startStage(0, { countdownSeconds: 10, durationSeconds: 60, challengeIds: ['case'] }, [{ id: 'case', status: 'published' }]);
  const tournament = schedule.snapshot();
  const match = tournament.bracket.upper[0].matches[0];
  const competition = { phase: 'knockout', waves: [] };
  const values = new Map();
  const storage = { getItem: (key) => values.get(key), setItem: (key, value) => values.set(key, value) };
  const view = (team, activeKey) => teamVSIntro({ team, tournament, competition, now, storage, activeKey });
  const home = teams.find((team) => team.id === match.home.team.id);
  const away = teams.find((team) => team.id === match.away.team.id);
  const intro = view(home);
  assert.equal(intro.match.id, match.id);
  assert.equal(view(away).match.id, match.id);
  assert.equal(intro.start, 1000);
  assert.equal(intro.duration, 10000);
  markTeamVSSeen(intro.key, storage);
  assert.equal(view(home), null);
  assert.equal(view(home, intro.key).match.id, match.id); // the live mount keeps playing
  assert.equal(view({ ...home, account: 'Disabled' }), null);
  now = 11000;
  assert.equal(view(home), null);
  assert.equal(sharedWaitingData({ team: home, tournament, competition, roster: teams, now }).permissions.viewOfficialChallenges, true);
  assert.equal(schedule.snapshot().sessions[0].matchStart, 11000);
  assert.equal(schedule.snapshot().sessions[0].endsAt, 71000);
});
