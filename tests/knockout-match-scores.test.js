import test from 'node:test';
import assert from 'node:assert/strict';
import { knockoutMatchScores } from '../frontend/src/features/admin/tournament/knockoutMatchScores.js';
import { createCompetitionMock } from '../frontend/src/features/admin/competition/competitionMock.js';
import { createTournamentSchedule } from '../frontend/src/features/admin/tournament/tournamentSchedule.js';
import { teams } from '../frontend/src/features/bracket/previewData.js';

const match = { id: 'W1', home: { team: { id: 'A' } }, away: { team: { id: 'B' } } };
const session = { challengeIds: ['C1'] };
const tx = (id, properties) => ({ id, phase: 'knockout', matchId: 'W1', teamId: 'A', challengeId: 'C1', type: 'award', amount: 100, ...properties });

test('match scoring uses only eligible official match transactions and adjustments', () => {
  const transactions = [
    tx('award', {}), tx('penalty', { type: 'penalty', amount: -10 }),
    tx('adjust', { type: 'match-adjustment', amount: 5 }),
    tx('opponent', { teamId: 'B', amount: 30 }),
    tx('phase-one', { phase: 'phase-one', amount: 999 }),
    tx('another-match', { matchId: 'W2', amount: 999 }),
    tx('practice', { practice: true, amount: 999 }),
    tx('global-adjustment', { type: 'adjustment', amount: 999 }),
  ];
  assert.deepEqual(knockoutMatchScores({ match, session, transactions }), [95, 30]);
});

test('match scoring fails closed on duplicate or invalid transactions', () => {
  assert.throws(() => knockoutMatchScores({ match, session, transactions: [tx('same', {}), tx('same', {})] }), /duplicate/);
  assert.throws(() => knockoutMatchScores({ match, session, transactions: [tx('invalid', { amount: NaN })] }), /Invalid/);
  assert.throws(() => knockoutMatchScores({ match, session, transactions: [tx('unassigned', { challengeId: 'C2' })] }), /unassigned/);
});

test('shared adapters persist independent match transactions and adjustments without changing team totals', () => {
  let now = 1000;
  const data = new Map();
  const storage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const schedule = createTournamentSchedule({ storage, now: () => now });
  schedule.seed(teams);
  const cases = [{ id: 'C1', status: 'published', phase: 'knockout', tournamentStage: 0 }];
  schedule.startStage(0, { countdownSeconds: 0, durationSeconds: 60, challengeIds: ['C1'] }, cases);
  const adapter = createCompetitionMock({ teams, tournament: schedule, storage, now: () => now });
  adapter.transition('startPhaseOne'); adapter.transition('endPhaseOne'); adapter.transition('beginKnockout');
  const matches = schedule.snapshot().bracket.upper[0].matches;
  const scoring = { initialPoints: 100, decayInterval: 10, decayAmount: 10, minimumPoints: 10, wrongPenalty: 5 };
  const submit = (match, verdict, requestId) => {
    const teamId = match.home.team.id;
    adapter.acceptSubmission({ id: requestId, teamId, challengeId: 'C1', phase: 'knockout', matchId: match.id });
    adapter.finishSubmission(requestId, { teamId, challengeId: 'C1', phase: 'knockout', matchId: match.id, verdict, scoring });
  };
  submit(matches[0], 'accepted', 'one');
  submit(matches[1], 'wrong-answer', 'two');
  assert.deepEqual(adapter.matchScores(matches[0].id), [100, 0]);
  assert.deepEqual(adapter.matchScores(matches[1].id), [-5, 0]);
  now += 11000;
  submit(matches[1], 'accepted', 'three');
  assert.deepEqual(adapter.matchScores(matches[1].id), [95, 0]);
  const before = adapter.snapshot().teams.find((team) => team.id === matches[0].home.team.id).points;
  adapter.adjustMatch(matches[0].id, matches[0].home.team.id, 7, 'Review');
  assert.equal(adapter.snapshot().teams.find((team) => team.id === matches[0].home.team.id).points, before);
  const reload = createCompetitionMock({ teams, tournament: schedule, storage, now: () => now });
  assert.deepEqual(reload.matchScores(matches[0].id), [107, 0]);
  assert.deepEqual(reload.matchScores(matches[1].id), [95, 0]);
  assert.equal(reload.snapshot().firstAccepted[JSON.stringify(['knockout', 'competition', matches[1].id, 'C1'])], 12000);
  assert.equal(reload.snapshot().transactions.find((item) => item.type === 'match-adjustment').reason, 'Review');
  assert.ok(reload.snapshot().activity.some((item) => item.action === 'Match score adjustment'));
});

test('later verdict waits durably for earlier acceptance across simultaneous matches', () => {
  let now = 1000;
  const data = new Map();
  const storage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const schedule = createTournamentSchedule({ storage, now: () => now });
  schedule.seed(teams);
  schedule.startStage(0, { countdownSeconds: 0, durationSeconds: 60, challengeIds: ['C1'] }, [{ id: 'C1', status: 'published' }]);
  const adapter = createCompetitionMock({ teams, tournament: schedule, storage, now: () => now });
  adapter.transition('startPhaseOne'); adapter.transition('endPhaseOne'); adapter.transition('beginKnockout');
  const [first, second] = schedule.snapshot().bracket.upper[0].matches;
  const scoring = { initialPoints: 100, decayInterval: 10, decayAmount: 10, minimumPoints: 10, wrongPenalty: 5 };
  const request = (match, id) => ({ id, teamId: match.home.team.id, challengeId: 'C1', phase: 'knockout', matchId: match.id });
  const early = request(first, 'early');
  const late = request(second, 'late');
  adapter.acceptSubmission(early);
  now += 11000;
  adapter.acceptSubmission(late);
  assert.equal(adapter.finishSubmission(late.id, { ...late, verdict: 'accepted', scoring }).status, 'pending');
  assert.deepEqual(adapter.matchScores(second.id), [0, 0]);
  const reloaded = createCompetitionMock({ teams, tournament: schedule, storage, now: () => now });
  reloaded.finishSubmission(early.id, { ...early, verdict: 'accepted', scoring });
  assert.equal(reloaded.snapshot().pendingSubmissions.length, 0);
  assert.deepEqual(reloaded.matchScores(first.id), [100, 0]);
  assert.deepEqual(reloaded.matchScores(second.id), [100, 0]);
  assert.equal(reloaded.finishSubmission(late.id, late).amount, 100);
  assert.equal(reloaded.snapshot().transactions.length, 2);
});

test('acceptance persists source, language and a monotonic sequence across reload', () => {
  let now = 1000;
  const data = new Map();
  const storage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const schedule = createTournamentSchedule({ storage, now: () => now });
  schedule.seed(teams);
  schedule.startStage(0, { countdownSeconds: 0, durationSeconds: 60, challengeIds: ['C1'] }, [{ id: 'C1', status: 'published' }]);
  const adapter = createCompetitionMock({ teams, tournament: schedule, storage, now: () => now });
  adapter.transition('startPhaseOne'); adapter.transition('endPhaseOne'); adapter.transition('beginKnockout');
  const [first, second] = schedule.snapshot().bracket.upper[0].matches;
  const request = (match, id) => ({ id, teamId: match.home.team.id, challengeId: 'C1', phase: 'knockout', matchId: match.id, code: 'return 1', language: 'python' });
  const one = request(first, 'one');
  const two = request(second, 'two');
  adapter.acceptSubmission(one);
  now++;
  adapter.acceptSubmission(two);
  const restored = createCompetitionMock({ teams, tournament: schedule, storage, now: () => now });
  const pending = restored.snapshot().pendingSubmissions;
  assert.equal(pending[0].code, one.code);
  assert.equal(pending[0].language, 'python');
  assert.equal(pending[0].at, 1000);
  assert.ok(pending[1].acceptanceSequence > pending[0].acceptanceSequence);
  assert.equal(pending[0].status, 'requires-reconciliation'); // no frozen judge inputs
  assert.throws(() => restored.finishSubmission('one', { ...one, code: 'changed' }), /inputs changed/);
});

test('recovery uses the frozen judge inputs after expiry and scores each request once', () => {
  let time = 1000;
  const data = new Map();
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key,value) => data.set(key,value) };
  const create = () => createCompetitionMock({ teams, storage, now: () => time });
  const admin = create();
  admin.setPhaseOneDuration(0,1);
  admin.transition('startPhaseOne');
  const context = { problem: { publicTests: [{}] }, scoring: {
    initialPoints:100, minimumPoints:10, decayInterval:10, decayAmount:10, wrongPenalty:5,
  } };
  const request = { phase:'phase-one', teamId:teams[0].id, challengeId:'x', language:'python',
    code:'def solve():\n    return 1', context };
  admin.acceptSubmission({ ...request, id:'first' });
  admin.acceptSubmission({ ...request, id:'repeat' });
  admin.acceptSubmission({ ...request, id:'wrong', code:'def solve():\n    pass' });
  context.scoring.initialPoints = 500;
  time += 60000;
  assert.throws(() => admin.acceptSubmission({ ...request, id:'late', at:1000 }), /closed/);
  admin.transition('endPhaseOne');
  const restored = create();
  restored.recoverSubmissions();
  restored.recoverSubmissions();
  const state = create().snapshot();
  assert.deepEqual(state.submissions.map(s=>s.amount),[-5,0,100]);
  assert.equal(state.transactions.length,2);
  assert.equal(state.pendingSubmissions.length,0);
  assert.ok(state.submissions.every(s=>Date.parse(s.time)===1000));
});

test('legacy requests remain flagged without invented inputs and unrelated cases can settle', () => {
  const legacy = { id:'legacy', phase:'phase-one', teamId:teams[0].id, challengeId:'old' };
  const data = new Map();
  const storage = { getItem:key=>data.get(key)??null, setItem:(key,value)=>data.set(key,value) };
  const key = 'code-competition-scores-v1';
  storage.setItem(key,JSON.stringify({ teams:createCompetitionMock({teams}).snapshot().teams,
    transactions:[],submissions:[],activity:[],serial:0,pendingSubmissions:[legacy] }));
  const adapter = createCompetitionMock({teams,storage});
  adapter.recoverSubmissions();
  assert.deepEqual(JSON.parse(storage.getItem(key)).pendingSubmissions,[{...legacy,status:'requires-reconciliation'}]);
  adapter.transition('startPhaseOne');
  const request = {...legacy,id:'new',challengeId:'other'};
  adapter.acceptSubmission(request);
  assert.equal(adapter.finishSubmission('new',{...request, verdict:'accepted',scoring:{
    initialPoints:100, minimumPoints:10, decayInterval:10, decayAmount:10, wrongPenalty:5,
  }}).amount,100);
});
