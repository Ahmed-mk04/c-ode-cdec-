import assert from 'node:assert/strict';
import test from 'node:test';
import { buildDoubleElimination } from '../frontend/src/features/bracket/doubleElimination.js';
import { sharedTeamProfile } from '../frontend/src/features/my-team/sharedTeamProfile.js';

const roster = Array.from({ length: 16 }, (_, index) => ({
  id: String(index + 1), name: `Team ${index + 1}`, members: ['One', 'Two'], workstation: `PC-${index + 1}`,
  account: 'Enabled', active: true, points: 100 - index, solved: 0, submissions: 0,
}));
const base = { phase: 'knockout', teams: roster, transactions: [], awarded: {}, waves: [] };
const profile = (id, { results = {}, sessions = [], competition = base, published = [], bracket = true } = {}) =>
  sharedTeamProfile({
    team: roster.find((team) => team.id === id), roster, competition, published, now: 50,
    tournament: { teams: bracket ? roster : [], bracket: bracket ? buildDoubleElimination(roster, results) : null, sessions },
  });

test('My Team shows only known opponents and marks only stage participants as in match', () => {
  assert.equal(profile('1', { bracket: false }).tournament.opponent, null);
  assert.equal(profile('1').competition.statusLabel, 'Waiting');
  assert.equal(profile('1').tournament.opponent.id, '16');
  assert.equal(profile('1', { results: { W1: [3, 1] } }).tournament.opponent, null);
  const countdown = [{ index: 0, status: 'running', matchStart: 60_000, endsAt: 120_000 }];
  assert.equal(profile('1', { sessions: countdown }).competition.statusLabel, 'Waiting');
  assert.match(profile('1', { sessions: countdown }).tournament.scheduleLabel, /Scheduled \/\/ 1970-01-01 00:01 UTC/);
  const sessions = [{ index: 0, status: 'running', matchStart: 40, endsAt: 60 }];
  assert.equal(profile('1', { sessions }).competition.statusLabel, 'In Match');
  assert.equal(profile('1', { sessions, competition: { ...base, phase: 'phase-one' } }).competition.statusLabel, 'Waiting');
  const results = { W1: [1, 3], W2: [3, 1] };
  assert.equal(profile('1', { results }).competition.statusLabel, 'Awaiting Next Stage');
  assert.equal(profile('1', { results }).tournament.matches[0].score, '1–3');
  const later = [{ index: 3, status: 'running', matchStart: 40, endsAt: 60 }];
  assert.equal(profile('1', { results, sessions: later }).competition.statusLabel, 'Awaiting Next Stage');
  assert.equal(profile('1', { results: { ...results, L1: [1, 3] } }).competition.statusLabel, 'Eliminated');
});

test('My Team separates final qualification from confirmed placement', () => {
  const results = Object.fromEntries(Array.from({ length: 14 }, (_, index) => [`W${index + 1}`, [3, 1]]));
  assert.equal(profile('1', { results }).competition.statusLabel, 'Awaiting Final');
  assert.equal(profile('1', { results }).tournament.finalPlacement, null);
  const final = { ...results, W15: [3, 1] };
  assert.equal(profile('1', { results: final }).competition.statusLabel, 'Finished');
  assert.equal(profile('1', { results: final }).tournament.finalPlacement, '1st place');
  assert.equal(profile('1', { results: final }).tournament.opponent, null);
});

test('My Team shares standings and seals unpublished and locked case details', () => {
  const competition = {
    ...base, phase: 'phase-one',
    teams: roster.map((team) => team.id === '2' ? { ...team, points: 120, solved: 1, submissions: 2 } : team),
    waves: [{ id: 'A', name: 'First', unlocked: true }, { id: 'B', name: 'Second', unlocked: false }],
    awarded: { '["phase-one","one","2"]': true },
    transactions: [{ type: 'award', teamId: '2', phase: 'phase-one', challengeId: 'one', amount: 20 }],
  };
  const team = profile('2', { competition, published: [
    { id: 'one', title: 'Known case', status: 'published', waveId: 'A' },
    { id: 'two', title: 'Sealed case', status: 'published', waveId: 'B' },
    { id: 'draft', status: 'draft', waveId: 'A' },
  ] });
  assert.deepEqual([team.statistics.rank, team.statistics.points, team.statistics.solved, team.statistics.submissions], [1, 120, 1, 2]);
  assert.deepEqual(team.cases.map(({ status, title }) => [status, title]), [['solved', 'Known case'], ['locked', undefined]]);
  assert.equal(team.cases[0].attempts, null);
});
