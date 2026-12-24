import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createCompetitionMock, filterSubmissions, validateScoring } from '../frontend/src/features/admin/competition/competitionMock.js';
import { createChallengeAdapter, importTemplate } from '../frontend/src/features/admin/challenges/challengeModel.js';

const config = { initialPoints: 100, decayInterval: 60, decayAmount: 10, minimumPoints: 20, wrongPenalty: 30 };
const make = () => createCompetitionMock({ teams: [{ id: 'A', name: 'A' }, { id: 'B', name: 'B' }], now: () => 1_000 });
describe('Phase 03 competition mock foundation', () => {
  it('rejects invalid transitions without changing state', () => {
    const mock = createCompetitionMock({ teams: ['A', 'B', 'C', 'D', 'E', 'F'].map((id) => ({ id, name: id })), now: () => 1_000 });
    assert.equal(mock.snapshot().phase, 'preparation');
    assert.throws(() => mock.transition('openWaiting'), /not available/);
    assert.throws(() => mock.transition('playOpening'), /not available/);
    mock.transition('startPhaseOne'); mock.transition('pause');
    mock.transition('endPhaseOne'); mock.transition('beginKnockout'); mock.transition('endCompetition');
    assert.equal(mock.snapshot().phase, 'completed');
  });
  it('validates scoring configuration', () => {
    assert.equal(validateScoring(config), true);
    assert.throws(() => validateScoring({ ...config, decayInterval: 0 }));
    assert.throws(() => validateScoring({ ...config, minimumPoints: 101 }));
    assert.throws(() => validateScoring({ ...config, wrongPenalty: -1 }));
  });
  it('safeguards profile dependencies and logs changes', () => {
    const mock = make();
    const profile = mock.saveProfile({ name: 'Illustrative', scoring: config });
    assert.throws(() => mock.removeProfile(profile.id, [{ scoringMode: 'profile', scoringProfileId: profile.id }]), /assigned/);
    mock.removeProfile(profile.id, []);
    assert.equal(mock.snapshot().profiles.length, 0);
    assert.ok(mock.snapshot().activity.some((entry) => entry.action === 'Delete scoring profile'));
  });
  it('starts independent decay only at first acceptance, freezing awards and preventing duplicates', () => {
    const mock = make();
    const verdict = (teamId, challengeId, status, at) => mock.recordVerdict({ teamId, challengeId, phase: 'phase-one', verdict: status, scoring: config, at });
    assert.equal(verdict('A', 'one', 'wrong-answer', 0).amount, -30);
    assert.equal(verdict('A', 'one', 'accepted', 120_000).amount, 100);
    assert.equal(verdict('B', 'one', 'accepted', 180_000).amount, 90);
    assert.equal(verdict('A', 'one', 'accepted', 240_000).amount, 0);
    assert.equal(verdict('B', 'two', 'accepted', 240_000).amount, 100);
    assert.equal(mock.snapshot().teams.find((team) => team.id === 'A').points, 70);
  });
  it('scopes knockout challenge decay independently to each head-to-head match', () => {
    const mock = createCompetitionMock({ teams: ['A', 'B', 'C', 'D', 'E', 'F'].map((id) => ({ id, name: id })), now: () => 1_000 });
    const accept = (teamId, matchId, at) => mock.recordVerdict({
      teamId, challengeId: 'shared-case', phase: 'knockout', matchId, verdict: 'accepted', scoring: config, at,
    });
    assert.equal(accept('A', 'M1', 10_000).amount, 100);
    assert.equal(accept('C', 'M2', 20_000).amount, 100);
    assert.equal(accept('E', 'M3', 30_000).amount, 100);
    assert.equal(accept('B', 'M1', 70_000).amount, 90);
    assert.equal(accept('D', 'M2', 140_000).amount, 80);
    const snapshot = mock.snapshot();
    assert.equal(snapshot.firstAccepted[JSON.stringify(['knockout', 'competition', 'M1', 'shared-case'])], 10_000);
    assert.equal(snapshot.firstAccepted[JSON.stringify(['knockout', 'competition', 'M2', 'shared-case'])], 20_000);
    assert.equal(snapshot.firstAccepted[JSON.stringify(['knockout', 'competition', 'M3', 'shared-case'])], 30_000);
  });
  it('retains one reward through twenty persisted reloads even if the legacy awarded index is missing', () => {
    const values = new Map();
    const storage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
    const create = () => createCompetitionMock({ storage, teams: [{ id: 'A', name: 'A' }], now: () => 1000 });
    const request = { teamId: 'A', challengeId: 'persisted', phase: 'phase-one', verdict: 'accepted', scoring: config, at: 1000 };
    assert.equal(create().recordVerdict(request).amount, 100);
    for (let index = 0; index < 20; index += 1) {
      const data = JSON.parse(storage.getItem('code-competition-scores-v1'));
      data.awarded = {};
      storage.setItem('code-competition-scores-v1', JSON.stringify(data));
      const restored = create();
      assert.equal(restored.recordVerdict(request).amount, 0);
      assert.equal(restored.snapshot().teams[0].points, 100);
      assert.equal(restored.snapshot().transactions.filter((item) => item.type === 'award').length, 1);
      assert.equal(restored.snapshot().firstAccepted[JSON.stringify(['phase-one', 'competition', 'persisted'])], 1000);
    }
  });
  it('allows negative scores, repeated penalties and no penalty for infrastructure errors or practice', () => {
    const mock = make();
    const submit = (verdict, practice = false) => mock.recordVerdict({ teamId: 'A', challengeId: 'one', phase: 'phase-one', verdict, scoring: config, practice });
    submit('wrong-answer'); submit('runtime-error'); submit('internal-error'); submit('wrong-answer', true);
    assert.equal(mock.snapshot().teams[0].points, -60);
    assert.equal(mock.snapshot().teams[0].submissions, 3);
  });
  it('requires reasons and audits score adjustments; wave unlock does not start decay', () => {
    const mock = make();
    assert.throws(() => mock.adjust('A', 5, ' '), /reason/);
    mock.adjust('A', -15, 'Correction');
    const wave = mock.addWave('Wave A');
    assert.throws(() => mock.unlockWave(wave.id), /Phase One/);
    mock.transition('startPhaseOne'); mock.unlockWave(wave.id);
    assert.deepEqual(mock.snapshot().firstAccepted, {});
    assert.equal(mock.snapshot().teams[0].points, -15);
    assert.equal(mock.snapshot().activity.find((entry) => entry.action === 'Score adjustment').reason, 'Correction');
  });
  it('automatically unlocks only the first wave with published Phase One challenges', () => {
    const challenges = createChallengeAdapter();
    const mock = createCompetitionMock({ ...make(), getChallenges: () => challenges.list() });
    const first = mock.addWave('Wave 1');
    const second = mock.addWave('Wave 2');
    const item = { ...structuredClone(importTemplate.challenges[0]), waveId: first.id, wave: first.name, status: 'published' };
    challenges.save(item);
    mock.transition('startPhaseOne');
    const waves = mock.snapshot().waves;
    assert.equal(waves.find((wave) => wave.id === first.id).unlocked, true);
    assert.equal(waves.find((wave) => wave.id === second.id).unlocked, false);
  });
  it('renames and reorders waves without losing assignments and prevents deletion of nonempty waves', () => {
    const mock = make(); const challenges = createChallengeAdapter();
    const wave = mock.addWave('Wave 1'); const second = mock.addWave('Wave 2');
    challenges.save(structuredClone(importTemplate.challenges[0]));
    mock.renameWave(wave.id, 'Renamed', challenges);
    assert.equal(challenges.get('CASE-001').wave, 'Renamed');
    assert.throws(() => mock.removeWave(wave.id, challenges.list()), /empty/);
    mock.moveWave(second.id, -1);
    assert.equal(mock.snapshot().waves[0].name, 'Wave 2');
    challenges.save({ ...challenges.get('CASE-001'), waveId: second.id, wave: second.name }, 'CASE-001');
    mock.removeWave(wave.id, challenges.list());
    assert.equal(challenges.get('CASE-001').wave, 'Wave 2');
  });
  it('filters mock submissions and keeps source code out of transactions and audit', () => {
    const mock = make();
    mock.recordVerdict({ teamId: 'A', challengeId: 'one', phase: 'phase-one', verdict: 'wrong-answer', scoring: config, language: 'python', code: 'example source' });
    mock.recordVerdict({ teamId: 'B', challengeId: 'two', phase: 'phase-one', verdict: 'accepted', scoring: config, language: 'c' });
    const snapshot = mock.snapshot();
    assert.equal(filterSubmissions(snapshot.submissions, { verdict: 'accepted' }).length, 1);
    assert.equal(filterSubmissions(snapshot.submissions, { query: 'one', language: 'python' }).length, 1);
    assert.equal(filterSubmissions(snapshot.submissions, { query: 'missing' }).length, 0);
    assert.equal(JSON.stringify(snapshot.activity).includes('example source'), false);
    assert.equal(JSON.stringify(snapshot.transactions).includes('example source'), false);
  });
  it('retains score history for teams removed from the roster', () => {
    const mock = make();
    mock.adjust('A', -10, 'Correction');
    mock.syncTeams([{ id: 'B', name: 'B' }]);
    const removed = mock.snapshot().teams.find((team) => team.id === 'A');
    assert.equal(removed.points, -10);
    assert.equal(removed.active, false);
    assert.throws(() => mock.adjust('A', 1, 'another correction'), /no longer active/);
  });
  it('initializes shared score data from the existing team preview', () => {
    const mock = createCompetitionMock({ teams: [{ id: 'A', name: 'Team', points: 123, solved: 2, submissions: 3 }] });
    assert.equal(mock.snapshot().teams[0].points, 123);
    mock.syncTeams([{ id: 'A', name: 'Renamed', points: 999 }]);
    assert.equal(mock.snapshot().teams[0].points, 123);
  });
  it('records manual score changes without altering earned challenge awards', () => {
    const mock = make();
    mock.recordVerdict({ teamId: 'A', challengeId: 'one', phase: 'phase-one', verdict: 'accepted', scoring: config, at: 1000 });
    const before = mock.snapshot();
    const record = mock.adjust('A', -150, 'Manual correction');
    const after = mock.snapshot();
    assert.equal(after.teams[0].points, -50);
    assert.equal(record.before, 100);
    assert.equal(record.after, -50);
    assert.equal(record.reason, 'Manual correction');
    assert.equal(record.actor, 'Preview administrator');
    assert.equal(record.type, 'adjustment');
    assert.deepEqual(after.awarded, before.awarded);
    assert.deepEqual(after.firstAccepted, before.firstAccepted);
    assert.deepEqual(after.submissions, before.submissions);
    assert.deepEqual(after.transactions.slice(1), before.transactions);
  });
  it('rejects unsafe or out-of-order scores without changing records', () => {
    const mock = make();
    mock.adjust('A', Number.MAX_SAFE_INTEGER, 'Test boundary');
    const before = mock.snapshot();
    assert.throws(() => mock.adjust('A', 1, 'Overflow'), /supported range/);
    assert.deepEqual(mock.snapshot(), before);
    mock.recordVerdict({ teamId: 'B', challengeId: 'one', phase: 'phase-one', verdict: 'accepted', scoring: config, at: 2000 });
    const after = mock.snapshot();
    assert.throws(() => mock.recordVerdict({ teamId: 'A', challengeId: 'one', phase: 'phase-one', verdict: 'accepted', scoring: config, at: 1000 }), /precedes/);
    assert.deepEqual(mock.snapshot(), after);
  });
});
