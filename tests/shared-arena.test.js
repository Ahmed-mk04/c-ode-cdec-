import assert from 'node:assert/strict';
import test from 'node:test';
import { createChallengeAdapter, importTemplate } from '../frontend/src/features/admin/challenges/challengeModel.js';
import { createCompetitionMock } from '../frontend/src/features/admin/competition/competitionMock.js';
import { competitionClock } from '../frontend/src/features/admin/competition/competitionClock.js';
import { mockCompetition } from '../frontend/src/features/arena-editor/mockConfig.js';
import { TOURNAMENT_STAGES } from '../frontend/src/features/admin/tournament/tournamentSchedule.js';
import { createTournamentSchedule } from '../frontend/src/features/admin/tournament/tournamentSchedule.js';
import { buildSharedArenaWaves } from '../frontend/src/features/arena-editor/sharedArenaData.js';
import { hasProtectedDeclaration } from '../frontend/src/features/arena-editor/drafts.js';

function memoryStorage() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) };
}

test('Arena shares full admin records across tabs while TEAM receives only an allowlisted projection', () => {
  const publicStorage = memoryStorage();
  const admin = createChallengeAdapter({ publicStorage, privateStorage: publicStorage });
  const team = createChallengeAdapter({ publicStorage });
  const item = structuredClone(importTemplate.challenges[0]);
  item.publicTests[0].privateNote = 'private';
  admin.importDrafts([item]);
  assert.deepEqual(team.publicList(), []);
  const secondTab = createChallengeAdapter({ publicStorage, privateStorage: publicStorage });
  assert.deepEqual(secondTab.get(item.id).reference, item.reference);
  assert.deepEqual(secondTab.get(item.id).hiddenTests, item.hiddenTests);
  admin.save({ ...item, status: 'published' }, item.id);
  assert.throws(() => secondTab.save({ ...item, title: 'stale edit' }, item.id), /changed in another tab/);
  secondTab.refresh();
  secondTab.save({ ...secondTab.get(item.id), title: 'Updated from another tab' }, item.id);
  admin.refresh();
  assert.equal(admin.get(item.id).title, 'Updated from another tab');
  team.refresh();
  const [published] = team.publicList();
  assert.equal(published.id, item.id);
  assert.deepEqual(published.publicTests, [{ args: [1], expected: 2 }]);
  for (const key of ['reference', 'hiddenTests', 'comparison']) assert.equal(Object.hasOwn(published, key), false);
  assert.equal(published.scoring.wrongPenalty, item.scoring.wrongPenalty);
  assert.equal(team.get(item.id), null);
  const restored = createChallengeAdapter({ publicStorage, privateStorage: publicStorage });
  assert.deepEqual(restored.get(item.id).hiddenTests, item.hiddenTests);
  assert.deepEqual(restored.get(item.id).reference, item.reference);
  assert.deepEqual(restored.publicList(), team.publicList());
  assert.throws(() => restored.importDrafts([{ ...item, id: 'NEW' }, item]), /already exists/);
  assert.equal(restored.get('NEW'), null);
  assert.equal(createChallengeAdapter({ publicStorage }).get(item.id), null);
});

test('orphaned published projections can be removed without a private record', () => {
  const storage = memoryStorage();
  const owner = createChallengeAdapter({ publicStorage: storage, privateStorage: storage });
  const first = { ...structuredClone(importTemplate.challenges[0]), id: 'LEGACY-MISSING-EVIDENCE', title: 'Missing Evidence' };
  const second = { ...structuredClone(importTemplate.challenges[0]), id: 'LEGACY-SECRET-CODE', title: 'Secret Code' };
  owner.save({ ...first, status: 'published' });
  owner.save({ ...second, status: 'published' });
  storage.removeItem('code-challenge-admin-session-v1');
  const admin = createChallengeAdapter({ publicStorage: storage });
  assert.equal(admin.get('LEGACY-MISSING-EVIDENCE'), null);
  assert.equal(admin.publicList().length, 2);
  admin.remove('LEGACY-MISSING-EVIDENCE');
  admin.remove('LEGACY-SECRET-CODE');
  assert.deepEqual(admin.publicList(), []);
  assert.deepEqual(JSON.parse(storage.getItem('code-challenge-public-preview-v1')), []);
});

test('Competition Phase One duration is editable before start and persists through refresh', () => {
  const storage = memoryStorage();
  const create = () => createCompetitionMock({ storage, now: () => 1000 });
  const admin = create();
  assert.equal(admin.snapshot().phase, 'preparation');
  assert.equal(admin.snapshot().phaseOneDurationMinutes, 120);
  admin.setPhaseOneDuration(1, 15);
  assert.equal(admin.snapshot().phaseOneDurationMinutes, 75);
  admin.refreshScores();
  assert.equal(admin.snapshot().phaseOneDurationMinutes, 75);
  admin.transition('startPhaseOne');
  assert.equal(admin.snapshot().phaseOneClock.durationMs, 75 * 60 * 1000);
  assert.throws(() => admin.setPhaseOneDuration(2, 0), /before Phase One starts/);
  const restored = create();
  assert.equal(restored.snapshot().phase, 'phase-one');
  assert.equal(restored.snapshot().phaseOneClock.durationMs, 75 * 60 * 1000);
});

test('Competition reset preserves teams and configuration while clearing progress and audit-logging reset', () => {
  const storage = memoryStorage();
  const tournament = createTournamentSchedule({ storage });
  const admin = createCompetitionMock({ storage, teams: [{ id: 'TM-1', name: 'One' }], tournament, tournamentMode: 'shared', resetTournament: () => tournament.resetCompetition() });
  admin.setPhaseOneDuration(1, 5);
  admin.transition('startPhaseOne');
  admin.resetCompetition();
  const state = admin.snapshot();
  assert.equal(state.phase, 'preparation');
  assert.equal(state.phaseOneDurationMinutes, 65);
  assert.deepEqual(state.teams.map(({ id, points, submissions }) => [id, points, submissions]), [['TM-1', 0, 0]]);
  assert.equal(state.submissions.length, 0);
  assert.equal(state.tournament.sessions.length, 0);
  assert.ok(state.activity.some((entry) => entry.action === 'Reset competition'));
});


test('Arena migrates legacy session-only full records without fabricating missing preview data', () => {
  const storage = memoryStorage();
  const legacy = memoryStorage();
  const item = structuredClone(importTemplate.challenges[0]);
  const oldTab = createChallengeAdapter({ publicStorage: storage, privateStorage: legacy });
  oldTab.save({ ...item, status: 'published' });
  const migrated = createChallengeAdapter({ publicStorage: storage, privateStorage: storage, legacyStorage: legacy });
  assert.deepEqual(migrated.get(item.id), { ...item, status: 'published' });
  assert.equal(createChallengeAdapter({ publicStorage: storage, privateStorage: storage }).get(item.id).hiddenTests.length, item.hiddenTests.length);
  const orphan = memoryStorage();
  orphan.setItem('code-challenge-public-preview-v1', storage.getItem('code-challenge-public-preview-v1'));
  const unavailable = createChallengeAdapter({ publicStorage: orphan, privateStorage: orphan });
  assert.equal(unavailable.get(item.id), null);
  assert.equal(unavailable.list()[0]._publicOnly, true);
  assert.throws(() => unavailable.save(item, item.id), /full challenge record is missing/);
});

test('Arena retains unpublished records and rejects stale private writes across tabs', () => {
  const publicStorage = memoryStorage();
  const privateStorage = memoryStorage();
  const first = createChallengeAdapter({ publicStorage, privateStorage });
  const second = createChallengeAdapter({ publicStorage, privateStorage });
  const item = structuredClone(importTemplate.challenges[0]);
  first.save(item);
  assert.throws(() => second.save({ ...item, id: 'SECOND' }), /changed in another tab/);
  second.refresh();
  assert.deepEqual(second.get(item.id), item);
  assert.deepEqual(second.publicList(), []);
  assert.equal(publicStorage.getItem('code-challenge-public-preview-v1'), '[]');
});

test('Arena applies mock phase and team eligibility and omits drafts from the Team directory', () => {
  const item = importTemplate.challenges[0];
  const records = [{ ...item, status: 'published' }, { ...item, id: 'DRAFT', wave: 'Draft only' }];
  const competition = { phase: 'phase-one', waves: [{ id: 'W1', name: item.wave, unlocked: true }] };
  const make = (options) => buildSharedArenaWaves({ records, competition, teamEnabled: true, ...options });
  const [open] = make();
  assert.equal(open.unlockAt, 0);
  assert.deepEqual(open.cases.map(({ id }) => id), [item.id]);
  assert.equal(make().length, 1);
  assert.ok(make({ teamEnabled: false })[0].cases[0].unlockAt > Date.now());
  assert.ok(make({ competition: { ...competition, phase: 'phase-one-paused' } })[0].unlockAt > Date.now());
  assert.equal(make({ admin: true, teamEnabled: false })[0].unlockAt, 0);
  assert.deepEqual(make({ admin: true }).filter(({ id }) => !id.startsWith('stage-')).map(({ label }) => label), [item.wave, 'Phase One · Unassigned', 'Sudden Death']);
});

test('Arena reopens unassigned Knockout drafts for Admin without exposing them to Team', () => {
  const draft = { ...importTemplate.challenges[0], phase: 'knockout', tournamentStage: null };
  const competition = { phase: 'phase-one', waves: [] };
  const input = { records: [draft], competition };
  const groups = buildSharedArenaWaves({ ...input, admin: true });
  assert.equal(groups.filter((entry) => entry.id.startsWith('stage-')).length, 7);
  const group = groups.find((entry) => entry.id === 'unassigned-stage');
  assert.equal(group.label, 'Knockout · Unassigned');
  assert.equal(group.cases[0].id, draft.id);
  assert.deepEqual(buildSharedArenaWaves(input), []);
});

test('Competition refresh picks up empty waves and retains prior unlocks after another wave is created', () => {
  const storage = memoryStorage();
  const admin = createCompetitionMock({ storage });
  const team = createCompetitionMock({ storage });
  admin.transition('startPhaseOne');
  const first = admin.addWave('First');
  admin.unlockWave(first.id);
  const second = admin.addWave('Second');
  const waves = (adapter) => buildSharedArenaWaves({ records: [], competition: adapter.snapshot(), teamEnabled: true });
  assert.deepEqual(waves(team), []);
  team.refreshScores();
  assert.deepEqual(waves(team).map((wave) => [wave.label, wave.unlockAt === 0]), [['First', true], ['Second', false]]);
  admin.unlockWave(second.id);
  team.refreshScores();
  assert.deepEqual(waves(team).map((wave) => wave.unlockAt), [0, 0]);
  assert.deepEqual(waves(createCompetitionMock({ storage })).map((wave) => wave.unlockAt), [0, 0]);
  storage.removeItem('code-competition-context-v1');
  team.refreshScores();
  assert.deepEqual(waves(team), []);
  assert.equal(team.snapshot().phase, 'preparation');
});

test('Phase One countdown and Wave unlocks follow the persisted Competition Control lifecycle', () => {
  let now = 5000;
  const storage = memoryStorage();
  const create = () => createCompetitionMock({ storage, now: () => now });
  const control = create();
  const team = create();
  const wave = control.addWave('First wave');
  const duration = mockCompetition.durationSeconds * 1000;
  assert.equal(competitionClock(control.snapshot(), now), null);
  assert.throws(() => control.unlockWave(wave.id), /only unlock during Phase One/);
  control.transition('startPhaseOne');
  assert.equal(competitionClock(control.snapshot(), now).remainingMs, duration);
  assert.throws(() => control.transition('startPhaseOne'), /not available/);
  assert.equal(competitionClock(control.snapshot(), now - 500).remainingMs, duration);
  control.unlockWave(wave.id);
  now += 1000;
  team.refreshScores();
  assert.deepEqual(competitionClock(team.snapshot(), now), { durationMs: duration, remainingMs: duration - 1000, paused: false });
  control.transition('pause');
  now += 5000;
  assert.deepEqual(competitionClock(create().snapshot(), now), { durationMs: duration, remainingMs: duration - 1000, paused: true });
  assert.throws(() => control.unlockWave(wave.id), /only unlock during Phase One/);
  control.transition('resume');
  now += 1000;
  team.refreshScores();
  assert.equal(competitionClock(team.snapshot(), now).remainingMs, duration - 2000);
  assert.equal(team.snapshot().waves[0].unlocked, true);
  control.transition('endPhaseOne');
  assert.equal(competitionClock(create().snapshot(), now), null);
});

test('An already active legacy competition without a saved clock does not start one on reload', () => {
  const storage = memoryStorage();
  storage.setItem('code-competition-context-v1', JSON.stringify({ phase: 'phase-one', waves: [] }));
  const control = createCompetitionMock({ storage });
  assert.equal(competitionClock(control.snapshot(), Date.now()), null);
  control.transition('pause');
  control.transition('resume');
  assert.equal(competitionClock(control.snapshot(), Date.now()), null);
});

test('Published cases follow a stable Wave ID after rename and unresolved legacy records do not create groups', () => {
  const wave = { id: 'WAVE-7', name: 'Wave 1', unlocked: true };
  const competition = { phase: 'phase-one', waves: [wave] };
  const adapter = createChallengeAdapter({ getWaves: () => competition.waves });
  const published = { ...importTemplate.challenges[0], wave: '1', status: 'published' };
  adapter.save(published);
  assert.equal(adapter.get(published.id).waveId, wave.id);
  assert.throws(() => adapter.save({ ...published, id: 'ORPHAN', waveId: 'gone' }), /unknown Wave ID/);
  wave.name = 'Renamed';
  const records = [...adapter.publicList(), { ...published, id: 'LEGACY', wave: 'Missing label' }];
  const [group, orphan] = buildSharedArenaWaves({ records, competition, teamEnabled: true });
  assert.equal(group.label, 'Renamed');
  assert.deepEqual(group.cases.map((item) => item.id), [published.id]);
  assert.equal(orphan, undefined);
  assert.match(group.cases[0].starterCode.c.signature, /#include <stdbool.h>\n\nint addOne\(int value\) \{/);
  assert.match(group.cases[0].starterCode.cpp.signature, /int addOne\(int value\) \{/);
  assert.equal(group.cases[0].starterCode.python.signature, 'def addOne(value: int) -> int:');
});

test('Saved per-challenge scoring drives mock penalties without reducing the challenge reward', () => {
  const adapter = createChallengeAdapter();
  const item = { ...importTemplate.challenges[0], scoringMode: 'override', status: 'published' };
  item.scoring = { initialPoints: 180, decayInterval: 120, decayAmount: 15, minimumPoints: 30, wrongPenalty: 7 };
  adapter.save(item);
  const { scoring } = adapter.get(item.id);
  const competition = createCompetitionMock({ teams: [{ id: 'T1', name: 'Mock Team' }] });
  const submission = { teamId: 'T1', challengeId: item.id, phase: 'phase-one', scoring };
  assert.equal(competition.recordVerdict({ ...submission, verdict: 'wrong-answer' }).amount, -7);
  assert.equal(competition.recordVerdict({ ...submission, verdict: 'runtime-error' }).amount, -7);
  assert.equal(competition.recordVerdict({ ...submission, verdict: 'internal-error' }).amount, 0);
  assert.equal(competition.recordVerdict({ ...submission, verdict: 'accepted' }).amount, 180);
  assert.equal(competition.snapshot().teams[0].points, 166);
  assert.equal(adapter.publicList()[0].scoring.wrongPenalty, 7);
});

test('A published Knockout case opens only for a team assigned to the active stage', () => {
  const now = Date.now();
  const records = [{ ...importTemplate.challenges[0], status: 'published', phase: 'knockout', tournamentStage: 0 }];
  const competition = { phase: 'knockout', waves: [] };
  const tournament = {
    sessions: [{ index: 0, status: 'running', matchStart: now - 60_000, endsAt: now + 60_000, challengeIds: [records[0].id] }],
    bracket: { lower: [], upper: [{ matches: [{
      id: TOURNAMENT_STAGES[0].matches[0], status: 'upcoming', home: { team: { id: 'T1' } }, away: { team: { id: 'T2' } },
    }] }] },
  };
  const project = (teamId, teamEnabled = true) => buildSharedArenaWaves({ records, competition, tournament, teamId, teamEnabled })[0]?.cases[0];
  assert.equal(project('T1').unlockAt, 0);
  assert.equal(project('T3'), undefined);
  assert.ok(project('T1', false).unlockAt > now);
  tournament.sessions[0].status = 'paused';
  assert.ok(project('T1').unlockAt > now);
});

test('Shared Arena preserves custom solution text and protects a canonical declaration without locking the prelude', () => {
  const item = {
    ...importTemplate.challenges[0], status: 'published',
    templates: { python: 'import math\n\ndef addOne(value): return math.floor(value) + 1' },
    publicTests: [{ args: ['a, y = b'], expected: false }],
  };
  const competition = { phase: 'phase-one', waves: [{ id: 'WAVE-1', name: item.wave, unlocked: true }] };
  const [wave] = buildSharedArenaWaves({ records: [item], competition, teamEnabled: true });
  const [challenge] = wave.cases;
  const starter = challenge.starterCode.python;
  assert.equal(starter.signature, 'import math\n\ndef addOne(value: int) -> int:');
  assert.equal(starter.body, '    return math.floor(value) + 1');
  assert.equal(hasProtectedDeclaration('import math\n\ndef addOne(value: int) -> int:\n    return helper(value)\n\ndef helper(value):\n    return value + 1', starter.signature, starter.declaration), true);
  assert.equal(hasProtectedDeclaration('def wrong(value: int) -> int:\n    return value', starter.signature, starter.declaration), false);
  assert.deepEqual(challenge.publicTests[0].arguments, [{ name: 'value', value: '"a, y = b"' }]);
  assert.equal(challenge.publicTests[0].output, 'false');
});
