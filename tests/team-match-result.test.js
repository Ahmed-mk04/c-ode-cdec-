import test from 'node:test';
import assert from 'node:assert/strict';
import { createTournamentSchedule, TOURNAMENT_STAGES } from '../frontend/src/features/admin/tournament/tournamentSchedule.js';
import { teamMatchResult, markTeamResultSeen, claimTeamResult, playTeamResult } from '../frontend/src/features/waiting-room/teamMatchResult.js';
import { teamMatchContext } from '../frontend/src/features/admin/tournament/teamMatchContext.js';
import { sharedWaitingData } from '../frontend/src/features/waiting-room/sharedWaitingData.js';

test('confirmed upper-bracket defeat transfers, lower-bracket defeat eliminates, unrelated teams never see result', () => {
  let now = 1_000;
  const roster = Array.from({ length: 16 }, (_, index) => ({ id: `T${index + 1}`, name: `Team ${index + 1}`, account: 'Enabled' }));
  const schedule = createTournamentSchedule({ now: () => now });
  const challenge = { id: 'case', status: 'published' };
  schedule.seed(roster);
  schedule.startStage(0, { countdownSeconds: 1, durationSeconds: 1, challengeIds: ['case'] }, [challenge]);
  now = 3_001;
  schedule.confirmResult('W1', [3, 1]);
  let tournament = schedule.snapshot();
  const upper = tournament.bracket.upper[0].matches[0];
  const storageMap = new Map();
  const storage = { getItem: (key) => storageMap.get(key), setItem: (key, value) => storageMap.set(key, value) };
  const competition = { phase: 'knockout' };
  const scene = (team, activeKey) => teamMatchResult({ team, competition, tournament, now, storage, activeKey });
  const winner = roster.find((team) => team.id === upper.qualified.id);
  const loser = roster.find((team) => team.id === upper.loser.id);
  assert.equal(scene(winner).match.id, 'W1');
  const transfer = scene(loser);
  assert.equal(transfer.match.home.score, 3);
  assert.equal(transfer.match.away.score, 1);
  assert.equal(transfer.eliminated, false);
  assert.equal(transfer.transferred, true);
  assert.notEqual(sharedWaitingData({ team: loser, tournament, competition: { ...competition, waves: [] }, roster, now }).state, 'ELIMINATED');
  assert.equal(scene(roster.find((team) => team.id !== winner.id && team.id !== loser.id)), null);
  markTeamResultSeen(transfer.key, storage);
  assert.equal(scene(loser), null);
  assert.equal(scene(loser, transfer.key).match.id, 'W1');
  assert.equal(scene({ ...loser, account: 'Disabled' }), null);

  for (const id of TOURNAMENT_STAGES[0].matches.slice(1)) schedule.confirmResult(id, [3, 1]);
  schedule.startStage(1, { countdownSeconds: 1, durationSeconds: 1, challengeIds: ['case'] }, [challenge]);
  now = 6_002;
  schedule.confirmResult('L1', [3, 1]);
  tournament = schedule.snapshot();
  const lower = tournament.bracket.lower[0].matches[0];
  const eliminatedTeam = roster.find((team) => team.id === lower.loser.id);
  const eliminated = scene(eliminatedTeam);
  assert.equal(eliminated.match.id, 'L1');
  assert.equal(eliminated.eliminated, true);
  assert.equal(eliminated.transferred, false);
  assert.equal(teamMatchContext(tournament, eliminatedTeam.id).eliminated, true);
  const eliminatedData = sharedWaitingData({ team: eliminatedTeam, tournament, competition: { ...competition, waves: [] }, roster, now });
  assert.equal(eliminatedData.state, 'ELIMINATED');
  assert.equal(eliminatedData.permissions.viewOfficialChallenges, false);
  assert.equal(tournament.confirmedAt.L1, now);
  now += 10_001;
  assert.equal(scene(eliminatedTeam), null);
});

test('automatic result commit triggers participants only and failed persistence creates no event', () => {
  let now = 1000;
  let fail = false;
  const data = new Map();
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => {
    if (fail) throw new Error('write failed'); data.set(key, value);
  } };
  const roster = Array.from({ length: 16 }, (_, i) => ({ id: `T${i + 1}`, name: `Team ${i + 1}`, account: 'Enabled' }));
  const schedule = createTournamentSchedule({ storage, now: () => now });
  schedule.seed(roster);
  schedule.startStage(0, { countdownSeconds: 0, durationSeconds: 1, challengeIds: ['C'] }, [{ id: 'C', status: 'published' }]);
  now = 2000;
  schedule.endStage();
  schedule.advanceClosure('CLOSING', 'SETTLING');
  schedule.advanceClosure('SETTLING', 'READY_TO_FINALIZE');
  const plan = { matches: TOURNAMENT_STAGES[0].matches.map((id, i) => ({
    id, status: i === 0 ? 'READY' : 'TIE_BREAKER_REQUIRED', scores: i === 0 ? [8, 3] : [0, 0],
  })) };
  fail = true;
  assert.throws(() => schedule.commitStage(plan), /write failed/);
  assert.equal(schedule.snapshot().confirmedAt.W1, undefined);
  fail = false;
  schedule.commitStage(plan);
  const tournament = createTournamentSchedule({ storage, now: () => now }).snapshot();
  const match = tournament.bracket.upper[0].matches[0];
  const seen = new Map();
  const sessionStorage = { getItem: (key) => seen.get(key), setItem: (key, value) => seen.set(key, value) };
  const scene = (team) => teamMatchResult({ team, competition: { phase: 'knockout' }, tournament, now, storage: sessionStorage });
  assert.equal(scene(match.qualified).match.id, 'W1');
  assert.equal(scene(match.loser).transferred, true);
  assert.equal(scene(tournament.bracket.upper[0].matches[1].home.team), null);
  assert.deepEqual([scene(match.qualified).match.home.score, scene(match.loser).match.away.score], [8, 3]);
});

test('persistent participant claims serialize across tabs and allow late delivery', async () => {
  let now = 1000;
  const roster = Array.from({ length: 16 }, (_, i) => ({ id: `T${i + 1}`, name: `Team ${i + 1}`, account: 'Enabled' }));
  const schedule = createTournamentSchedule({ now: () => now });
  schedule.seed(roster);
  schedule.startStage(0, { countdownSeconds: 0, durationSeconds: 1, challengeIds: ['C'] }, [{ id: 'C', status: 'published' }]);
  now = 2000;
  schedule.confirmResult('W1', [8, 3]);
  const tournament = schedule.snapshot();
  const match = tournament.bracket.upper[0].matches[0];
  const seen = new Map();
  const storage = { getItem: (key) => seen.get(key), setItem: (key, value) => seen.set(key, value) };
  let tail = Promise.resolve();
  const locks = { request: (_name, fn) => { const result = tail.then(fn); tail = result.catch(() => {}); return result; } };
  const claim = (team) => claimTeamResult({ teamId: team.id, locks, storage,
    snapshot: () => ({ team, tournament, competition: { phase: 'knockout' } }) });
  const [first, second] = await Promise.all([claim(match.qualified), claim(match.qualified)]);
  assert.equal([first, second].filter(Boolean).length, 1);
  assert.equal((await claim(match.loser)).transferred, true);
  assert.equal(await claim(tournament.bracket.upper[0].matches[1].home.team), null);
  assert.equal(seen.size, 2);
});

test('interrupted playback resumes under an exclusive lock and completes only after animation', async () => {
  let now = 1000;
  const roster = Array.from({ length: 16 }, (_, i) => ({ id: `T${i + 1}`, name: `Team ${i + 1}`, account: 'Enabled' }));
  const schedule = createTournamentSchedule({ now: () => now });
  schedule.seed(roster);
  schedule.startStage(0, { countdownSeconds: 0, durationSeconds: 1, challengeIds: ['C'] }, [{ id: 'C', status: 'published' }]);
  now = 2000;
  schedule.confirmResult('W1', [8, 3]);
  const tournament = schedule.snapshot();
  const team = tournament.bracket.upper[0].matches[0].qualified;
  const values = new Map();
  const storage = { getItem: (key) => values.get(key), setItem: (key, value) => values.set(key, value) };
  let held = false;
  const locks = { request: async (_name, _options, task) => {
    if (held) return task(null);
    held = true;
    try { return await task({}); } finally { held = false; }
  } };
  let finish;
  let event;
  const start = (value, resolve) => { event = value; finish = resolve; };
  const play = () => playTeamResult({ teamId: team.id, locks, storage, snapshot: () => ({
    team, tournament, competition: { phase: 'knockout' },
  }), start });
  const first = play();
  assert.equal(values.get(event.key), 'PLAYING');
  await play();
  finish(false);
  await first;
  assert.equal(values.get(event.key), 'PLAYING');
  const resumed = play();
  finish(true);
  await resumed;
  assert.equal(values.get(event.key), 'COMPLETED');
  event = null;
  await play();
  assert.equal(event, null);
});
