import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCompetitionMock } from '../frontend/src/features/admin/competition/competitionMock.js';
import { createMockTeamsAdapter } from '../frontend/src/features/admin/teams/mockTeamsAdapter.js';
import { lockSharedScores } from '../frontend/src/features/admin/competition/lockSharedScores.js';

function memoryStorage() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}

test('competition adjustments persist, reject stale writers, and retain audit history', () => {
  const storage = memoryStorage();
  const teams = [{ id: 'A', name: 'A', points: 5 }];
  const first = createCompetitionMock({ teams, storage, now: () => 1000 });
  const second = createCompetitionMock({ teams, storage, now: () => 2000 });
  first.adjust('A', -10, 'Correction');
  assert.throws(() => second.adjust('A', 2, 'Stale'), /changed in another tab/);
  second.refreshScores();
  second.adjust('A', 2, 'Follow-up');
  const reloaded = createCompetitionMock({ teams, storage }).snapshot();
  assert.equal(reloaded.teams[0].points, -3);
  assert.deepEqual(reloaded.transactions.map((record) => record.reason), ['Follow-up', 'Correction']);
  assert.equal(reloaded.activity.filter((record) => record.action === 'Score adjustment').length, 2);
});

test('failed storage writes roll back score changes', () => {
  const storage = { getItem: () => null, setItem: () => { throw new Error('storage denied'); } };
  const mock = createCompetitionMock({ teams: [{ id: 'A', name: 'A', points: 5 }], storage });
  assert.throws(() => mock.adjust('A', 2, 'Correction'), /storage denied/);
  assert.equal(mock.snapshot().teams[0].points, 5);
  assert.equal(mock.snapshot().transactions.length, 0);
});

test('team adapter persists new roster entries without persisting credentials', () => {
  const storage = memoryStorage();
  const teams = createMockTeamsAdapter({ storage });
  const created = teams.create({ name: 'Test Team', members: ['One', 'Two'], workstation: 'PC-99', account: 'Enabled', password: 'temporary-secret' });
  assert.equal(createMockTeamsAdapter({ storage }).list().some((team) => team.id === created.id), true);
  assert.equal(storage.getItem('code-teams-preview-v1').includes('temporary-secret'), false);
});

test('shared adjustments and verdicts serialize through one lock and persist both transactions', async () => {
  const storage = memoryStorage();
  const teams = [{ id: 'A', name: 'A', points: 5 }];
  let tail = Promise.resolve();
  const locks = { request: (name, task) => {
    assert.equal(name, 'code-competition-scores-v1');
    const result = tail.then(task);
    tail = result.catch(() => {});
    return result;
  } };
  const create = () => {
    const adapter = createCompetitionMock({ teams, storage, now: () => 1000 });
    return lockSharedScores(adapter, { locks, refreshRoster: () => adapter.syncTeams(teams) });
  };
  const first = create();
  const second = create();
  const verdict = { teamId: 'A', challengeId: 'C', phase: 'phase-one', verdict: 'wrong-answer', scoring: { initialPoints: 100, decayInterval: 60, decayAmount: 10, minimumPoints: 20, wrongPenalty: 30 } };
  await Promise.all([first.adjust('A', 10, 'Correction', 5), second.recordVerdict(verdict)]);
  const reloaded = createCompetitionMock({ teams, storage }).snapshot();
  assert.equal(reloaded.teams[0].points, -15);
  assert.deepEqual(reloaded.transactions.map((record) => record.type), ['penalty', 'adjustment']);
  await assert.rejects(first.recordVerdict(verdict, () => {
    assert.equal(first.snapshot().teams[0].points, -15);
    throw new Error('Case was locked before commit');
  }), /locked before commit/);
  await assert.rejects(first.adjust('A', 2, 'Stale preview', 5), /score changed/);
  assert.equal(createCompetitionMock({ teams, storage }).snapshot().teams[0].points, -15);
});

test('shared score mutations fail explicitly when locking is unavailable', async () => {
  const adapter = lockSharedScores(createCompetitionMock({ teams: [{ id: 'A', name: 'A' }] }), { locks: null, refreshRoster: () => {} });
  await assert.rejects(adapter.adjust('A', 1, 'Correction'), /locking is unavailable/);
  await assert.rejects(adapter.recordVerdict({}), /locking is unavailable/);
  assert.equal(adapter.snapshot().teams[0].points, 0);
});

test('administrative snapshots share zero-point submissions and source across local persistence while excluding source from transactions and audit', () => {
  const storage = memoryStorage();
  const teams = [{ id: 'A', name: 'A' }];
  const create = () => createCompetitionMock({ teams, storage });
  const control = create();
  const observer = create();
  control.transition('openWaiting');
  control.recordVerdict({
    teamId: 'A', challengeId: 'C', phase: 'phase-one', verdict: 'wrong-answer', code: 'private draft',
    scoring: { initialPoints: 100, minimumPoints: 10, decayInterval: 60, decayAmount: 10, wrongPenalty: 0 },
  });
  observer.refreshScores();
  assert.equal(observer.snapshot().submissions[0].amount, 0);
  assert.equal(observer.snapshot().submissions[0].code, 'private draft');
  const saved = JSON.parse(storage.getItem('code-competition-scores-v1'));
  assert.equal(saved.submissions[0].code, 'private draft');
  assert.doesNotMatch(JSON.stringify(saved.transactions), /private draft/);
  assert.doesNotMatch(JSON.stringify(saved.activity), /private draft/);
  assert.deepEqual(new Set(create().snapshot().activity.map((entry) => entry.action)), new Set(['Competition transition', 'Simulated submission']));
});
