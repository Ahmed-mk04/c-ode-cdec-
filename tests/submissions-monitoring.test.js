import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCompetitionMock, filterSubmissions } from '../frontend/src/features/admin/competition/competitionMock.js';
import { enrichSubmission, submissionStats } from '../frontend/src/features/admin/competition/submissionData.js';
import { tokenizeSource } from '../frontend/src/features/admin/competition/submissionSource.js';
import { submitSolution } from '../frontend/src/features/arena-editor/simulation.js';

const scoring = { initialPoints: 100, decayInterval: 60, decayAmount: 10, minimumPoints: 20, wrongPenalty: 30 };
const memoryStorage = () => {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
};

test('submission records retain read-only source, summaries and context across local reload', () => {
  const storage = memoryStorage();
  const teams = [{ id: 'A', name: 'Cipher Works' }, { id: 'B', name: 'Shadow' }];
  const create = () => createCompetitionMock({ teams, storage, now: () => 5_000 });
  const control = create();
  const result = submitSolution({
    problem: {
      publicTests: [{ input: '1 2', output: '3' }],
      examples: [],
    },
    language: 'python',
    code: 'def solve(a, b):\n    return a + b\n',
  });
  const record = control.recordVerdict({
    teamId: 'A', challengeId: 'CASE-001', phase: 'phase-one', verdict: result.verdict, scoring,
    language: 'python', code: 'def solve(a, b):\n    return a + b\n',
    duration: result.duration, memory: result.memory,
    publicTests: result.publicTests.map(({ name, passed }) => ({ name, passed })),
    hiddenTests: { passed: result.passed - result.publicTests.filter((test) => test.passed).length, total: result.total - result.publicTests.length },
    passed: result.passed, total: result.total,
    stage: 'Wave 1', teamName: 'Cipher Works', challengeTitle: 'Sum Two', at: 4_000,
  });
  assert.equal(record.code, 'def solve(a, b):\n    return a + b\n');
  assert.deepEqual(record.publicTests, [{ name: 'Public test 1', passed: true }]);
  assert.deepEqual(record.hiddenTests, { passed: 5, total: 5 });
  const reloaded = create();
  reloaded.refreshScores();
  const [saved] = reloaded.snapshot().submissions;
  assert.equal(saved.id, record.id);
  assert.equal(saved.code, record.code);
  assert.equal(saved.teamName, 'Cipher Works');
  assert.equal(saved.challengeTitle, 'Sum Two');
  assert.equal(saved.stage, 'Wave 1');
  assert.deepEqual(saved.hiddenTests, { passed: 5, total: 5 });
  assert.equal(reloaded.snapshot().transactions[0].type, 'award');
  assert.equal(reloaded.snapshot().transactions[0].code, undefined);
  assert.doesNotMatch(JSON.stringify(reloaded.snapshot().activity), /def solve/);
});

test('practice verdicts never create official submission records or score changes', () => {
  const mock = createCompetitionMock({ teams: [{ id: 'A', name: 'Cipher Works' }] });
  const response = mock.recordVerdict({
    teamId: 'A', challengeId: 'CASE-001', phase: 'phase-one', verdict: 'accepted', scoring, practice: true,
    code: 'practice source',
  });
  assert.deepEqual(response, { amount: 0, practice: true });
  assert.equal(mock.snapshot().submissions.length, 0);
  assert.equal(mock.snapshot().transactions.length, 0);
  assert.equal(mock.snapshot().teams[0].points, 0);
});

test('shared submissions filter newest-first by verdict, phase, stage, language and identity search', () => {
  const mock = createCompetitionMock({ teams: [{ id: 'A', name: 'Cipher Works' }, { id: 'B', name: 'Shadow' }] });
  mock.recordVerdict({ teamId: 'A', challengeId: 'CASE-001', phase: 'phase-one', verdict: 'accepted', scoring, language: 'python', at: 1_000, teamName: 'Cipher Works', challengeTitle: 'Sum Two', stage: 'Wave 1' });
  mock.recordVerdict({ teamId: 'B', challengeId: 'CASE-002', phase: 'knockout', verdict: 'wrong-answer', scoring, language: 'cpp', at: 3_000, teamName: 'Shadow', challengeTitle: 'Missing Log', stage: 'Stage 1 · Winners Round of 16' });
  mock.recordVerdict({ teamId: 'A', challengeId: 'CASE-003', phase: 'phase-one', verdict: 'runtime-error', scoring, language: 'python', at: 2_000, teamName: 'Cipher Works', challengeTitle: 'Signal Path', stage: 'Wave 2' });
  const rows = mock.snapshot().submissions.map((row) => enrichSubmission(row, {
    teams: mock.snapshot().teams, challenges: [
      { id: 'CASE-001', title: 'Sum Two', phase: 'phase-one', wave: 'Wave 1' },
      { id: 'CASE-002', title: 'Missing Log', phase: 'knockout', tournamentStage: 0 },
      { id: 'CASE-003', title: 'Signal Path', phase: 'phase-one', wave: 'Wave 2' },
    ], tournament: null, transactions: mock.snapshot().transactions, waves: [],
  }));
  assert.deepEqual(filterSubmissions(rows, { sort: 'time' }).map((row) => row.time), ['1970-01-01T00:00:03.000Z', '1970-01-01T00:00:02.000Z', '1970-01-01T00:00:01.000Z']);
  assert.equal(filterSubmissions(rows, { query: 'shadow' }).length, 1);
  assert.equal(filterSubmissions(rows, { query: 'missing log' })[0].challengeId, 'CASE-002');
  assert.equal(filterSubmissions(rows, { query: 'sub-1' }).length, 1);
  assert.equal(filterSubmissions(rows, { phase: 'phase-one' }).length, 2);
  assert.equal(filterSubmissions(rows, { phase: 'knockout', verdict: 'wrong-answer' }).length, 1);
  assert.equal(filterSubmissions(rows, { stage: 'Wave 1' }).length, 1);
  assert.equal(filterSubmissions(rows, { language: 'cpp', sort: 'time' }).length, 1);
  assert.equal(filterSubmissions(rows, { query: 'nobody' }).length, 0);
});

test('submission statistics separate accepted, unsuccessful and pending verdicts', () => {
  const rows = [
    { verdict: 'accepted' }, { verdict: 'accepted' }, { verdict: 'wrong-answer' },
    { verdict: 'compilation-error' }, { verdict: 'pending' }, { verdict: 'internal-error' },
  ];
  assert.deepEqual(submissionStats(rows), { total: 6, accepted: 2, pending: 1, unsuccessful: 3 });
  assert.deepEqual(submissionStats([]), { total: 0, accepted: 0, pending: 0, unsuccessful: 0 });
});

test('enriched details resolve live identity, stage, match, transaction and available metrics without fabrication', () => {
  const submission = {
    id: 'SUB-4', teamId: 'TM-0001', challengeId: 'CASE-002', phase: 'knockout', stage: null,
    matchId: 'W1', verdict: 'accepted', amount: 100, before: 0, after: 100,
    language: 'cpp', duration: null, memory: null, publicTests: [{ name: 'Public test 1', passed: true }],
    hiddenTests: { passed: 4, total: 5 }, code: 'int solve() { return 1; }',
  };
  const view = enrichSubmission(submission, {
    teams: [{ id: 'TM-0001', name: 'Cipher Works' }],
    challenges: [{ id: 'CASE-002', title: 'Missing Log', phase: 'knockout', tournamentStage: 0 }],
    tournament: { bracket: { upper: [{ matches: [{ id: 'W1', home: { team: { id: 'TM-0001', name: 'Cipher Works' } }, away: { team: { id: 'TM-0002', name: 'Shadow' } } }] }], lower: [] } },
    transactions: [{ id: 'SUB-4', type: 'award', amount: 100, before: 0, after: 100, actor: 'Preview administrator', time: submission.time ?? '2026-12-23T00:00:00.000Z' }],
  });
  assert.equal(view.teamName, 'Cipher Works');
  assert.equal(view.challengeTitle, 'Missing Log');
  assert.equal(view.phaseLabel, 'Knockout');
  assert.equal(view.stageLabel, 'Stage 1 · Winners Round of 16');
  assert.equal(view.matchLabel, 'W1 · Cipher Works vs Shadow');
  assert.equal(view.durationLabel, 'Not available');
  assert.equal(view.memoryLabel, 'Not available');
  assert.equal(view.languageLabel, 'C++');
  assert.equal(view.transactionLabel, 'Award · +100 pts');
  assert.match(view.transactionDetail, /Preview administrator/);
  assert.equal(view.publicTests.length, 1);
  assert.deepEqual(view.hiddenTests, { passed: 4, total: 5 });
  assert.match(view.scoreLabel, /\+100/);
});

test('submission source tokenizer highlights languages without executing code', () => {
  const python = tokenizeSource('def solve(a):\n    # note\n    return a + 42\n', 'python');
  assert.ok(python.some((token) => token.kind === 'keyword' && token.text === 'def'));
  assert.ok(python.some((token) => token.kind === 'comment' && token.text.includes('# note')));
  assert.ok(python.some((token) => token.kind === 'number' && token.text === '42'));
  assert.equal(python.map((token) => token.text).join(''), 'def solve(a):\n    # note\n    return a + 42\n');
  const cpp = tokenizeSource('#include <string>\nint solve() { // mock\n  return 1;\n}', 'cpp');
  assert.ok(cpp.some((token) => token.kind === 'preprocessor' && token.text.includes('#include')));
  assert.ok(cpp.some((token) => token.kind === 'keyword' && token.text === 'return'));
  assert.ok(cpp.some((token) => token.kind === 'comment' && token.text.includes('// mock')));
  assert.equal(cpp.map((token) => token.text).join(''), '#include <string>\nint solve() { // mock\n  return 1;\n}');
});
