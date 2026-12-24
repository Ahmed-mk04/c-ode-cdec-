import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMatchScoreboard } from '../frontend/src/features/arena-editor/matchScoreboard.js';

const home = { id: 'A', name: 'Alpha' };
const away = { id: 'B', name: { invalid: true }, emblem: {}, emblemCode: 12 };
const fixture = () => ({
  team: home, competition: { phase: 'knockout' }, now: 100,
  tournament: {
    bracket: { upper: [{ name: 'Round 1', matches: [
      { id: 'W1', status: 'upcoming', home: { team: home }, away: { team: away } },
    ] }], lower: [] },
    sessions: [{ index: 0, status: 'running', matchStart: 50, endsAt: 200 }],
  },
  scores: () => [30, -10],
});

test('scoreboard uses live match projection and safe identity fields', () => {
  const data = fixture();
  let called;
  data.scores = (id) => { called = id; return [30, -10]; };
  const result = buildMatchScoreboard(data);
  assert.equal(called, 'W1');
  assert.equal(result.teamScore, 30);
  assert.equal(result.opponentScore, -10);
  assert.deepEqual(result.opponent, { id: 'B', name: 'B', emblem: '', emblemCode: '' });
  assert.equal(buildMatchScoreboard({ ...data, team: away }).teamScore, -10);
});

test('scoreboard skips missing, inactive, unresolved and expired matches', () => {
  const data = fixture();
  const scores = () => { throw new Error('must not initialize'); };
  for (const patch of [
    { team: null }, { tournament: {} }, { competition: { phase: 'preparation' } },
    { now: 10 }, { now: 200 },
  ]) assert.equal(buildMatchScoreboard({ ...data, scores, ...patch }), null);
  data.tournament.bracket.upper[0].matches[0].away.team = null;
  assert.equal(buildMatchScoreboard({ ...data, scores }), null);
});

test('scoreboard rejects invalid scores instead of inventing totals', () => {
  for (const values of [null, [1], [1, NaN], [1, {}]]) {
    assert.throws(() => buildMatchScoreboard({ ...fixture(), scores: () => values }), /invalid match scores/);
  }
});

test('paused knockout scoreboard retains the same participants and live projection', () => {
  const data = fixture();
  data.competition.phase = 'knockout-paused';
  Object.assign(data.tournament.sessions[0], { status: 'paused', pausedAt: 100 });
  data.now = 1000;
  const result = buildMatchScoreboard(data);
  assert.equal(result.team.id, 'A');
  assert.equal(result.opponent.id, 'B');
  assert.equal(result.teamScore, 30);
  assert.equal(result.opponentScore, -10);
});
