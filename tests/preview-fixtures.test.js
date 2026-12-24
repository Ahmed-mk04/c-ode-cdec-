import assert from 'node:assert/strict';
import { test } from 'node:test';
import { demoRankings, confirmedSeeds } from '../frontend/src/features/admin/tournament/tournamentDemo.js';
import { demoSubmissions } from '../frontend/src/features/admin/competition/submissionsDemo.js';
import { createCompetitionMock, filterSubmissions } from '../frontend/src/features/admin/competition/competitionMock.js';
import { OFFICIAL_RANKING_VERSION } from '../frontend/src/features/leaderboard-c-ode/sharedStandings.js';

test('demo tournament ranks are isolated and shared seeds require explicit confirmed eligible ranks', () => {
  assert.equal(demoRankings.length, 16);
  assert.deepEqual(demoRankings.map((team) => team.rank), Array.from({ length: 16 }, (_, i) => i + 1));
  const roster = demoRankings.map((team) => ({ ...team, account: 'Enabled' }));
  const adapter = createCompetitionMock({ teams: roster });
  const before = adapter.snapshot();
  assert.deepEqual(confirmedSeeds(before, roster), []);
  const rankings = roster.map((team, i) => ({ teamId: team.id, rank: i + 1, points: team.points }));
  assert.deepEqual(confirmedSeeds({ confirmedPhaseOneRankings: rankings }, roster), []);
  const official = rankings.map((entry) => ({ ...entry, rankingVersion: OFFICIAL_RANKING_VERSION }));
  assert.equal(confirmedSeeds({ confirmedPhaseOneRankings: official }, roster).length, 16);
  assert.deepEqual(confirmedSeeds({ confirmedPhaseOneRankings: official }, roster.slice(1)), []);
  assert.deepEqual(adapter.snapshot(), before);
});

test('isolated submission fixtures cover verdicts and do not affect shared scoring', () => {
  const adapter = createCompetitionMock();
  const before = adapter.snapshot();
  assert.ok(demoSubmissions.length >= 20);
  for (const verdict of ['accepted', 'wrong-answer', 'compilation-error', 'runtime-error', 'time-limit-exceeded', 'memory-limit-exceeded', 'pending', 'internal-error']) assert.ok(demoSubmissions.some((row) => row.verdict === verdict));
  assert.ok(filterSubmissions(demoSubmissions, { query: 'Cipher', verdict: 'accepted' }).length);
  assert.ok(demoSubmissions.every((row) => row.simulated && row.code));
  assert.deepEqual(adapter.snapshot(), before);
});
