// A whole event through the real server: 16 teams, Phase One, 7 stages, ties, champion.
import assert from 'node:assert/strict';
import { after, before, it } from 'node:test';
import { createEmbeddedDatabase } from '../backend/src/live/database.js';
import { generateStarter } from '../frontend/src/features/admin/challenges/languages.js';
import { TOURNAMENT_STAGES } from '../frontend/src/features/admin/tournament/tournamentSchedule.js';
import { ahead, env, serve, stopClock, teamPassword } from './live-helpers.js';

const definition = { name: 'addOne', parameters: [{ name: 'value', type: 'integer' }], returnType: 'integer' };
const declaration = generateStarter(definition, 'python').split('\n').find((line) => line.includes('('));
const challenge = (id, extra) => ({
  id, title: `Title ${id}`, difficulty: 'Easy', phase: 'knockout', wave: '', statement: 'Add one.', constraints: 'None.',
  examples: [{ input: '1', output: '2', explanation: 'One more.' }], function: definition, templates: {}, reference: { language: 'python', solution: 'def addOne(value): return value + 1' },
  publicTests: [{ args: [1], expected: 2 }], hiddenTests: [{ args: [2], expected: 3 }], comparison: { mode: 'exact', tolerance: 0 },
  scoring: { initialPoints: 100, decayInterval: 60, decayAmount: 10, minimumPoints: 10, wrongPenalty: 0 }, ...extra,
});
let database; let live; let admin; const teams = {};
before(async () => {
  database = await createEmbeddedDatabase();
  live = await serve(database);
  admin = live.client({ declaration, challengePhase: 'knockout' });
  await admin.login('admin', env.ADMIN_PASSWORD);
  for (let index = 1; index <= 16; index += 1) {
    const { id } = await admin.command('teams', 'create', { name: `Team ${index}`, members: ['A', 'B'], workstation: `PC-${index}`, account: 'Enabled', password: teamPassword, emblem: '' });
    teams[id] = live.client({ declaration, challengePhase: 'knockout' });
    assert.equal((await teams[id].login(`Team ${index}`, teamPassword)).status, 200);
  }
  await admin.command('competition', 'addWave', 'Wave 1');
  await admin.command('challenges', 'importChallenges', [
    challenge('P1', { phase: 'phase-one', wave: 'Wave 1' }),
    ...TOURNAMENT_STAGES.map((_, stage) => challenge(`K${stage}`, { tournamentStage: stage })),
    challenge('SD1', { phase: 'sudden-death' }), challenge('SD2', { phase: 'sudden-death' }),
  ], 'published');
});
after(async () => { stopClock(); live.stop(); await database.close(); });

const tournament = () => admin.state.tournament;
const keepAlive = () => Promise.all([admin, ...Object.values(teams)].map((client) => client.sync()));
// The published site learns the two teams of a match from the shared bracket.
async function matchesOf(stage) {
  const { buildDoubleElimination } = await import('../frontend/src/features/bracket/doubleElimination.js');
  const draw = buildDoubleElimination(tournament().teams, tournament().results, tournament().suddenDeathWinners);
  return [...draw.upper, ...draw.lower].flatMap((round) => round.matches)
    .filter((match) => TOURNAMENT_STAGES[stage].matches.includes(match.id))
    .map((match) => ({ id: match.id, home: match.home.team.id, away: match.away.team.id }));
}

it('goes from Phase One to a champion', async () => {
  const ids = Object.keys(teams);
  await admin.command('competition', 'transition', 'startPhaseOne');
  assert.equal((await teams[ids[4]].submit('P1', { phase: 'phase-one' })).status, 202);
  await live.settle('accepted');
  await admin.command('competition', 'transition', 'endPhaseOne');
  await admin.command('competition', 'confirmPhaseOneRankings', {});
  await admin.command('tournament', 'seed', []);
  assert.equal(tournament().teams.length, 16);
  assert.equal(tournament().teams[0].id, ids[4], 'the Phase One winner is the first seed');
  await admin.command('tournament', 'setKnockoutRoundDuration', 0, 30);
  await admin.command('competition', 'transition', 'beginKnockout');
  let opponent = null;

  for (let stage = 0; stage < TOURNAMENT_STAGES.length; stage += 1) {
    await admin.command('competition', 'startTournamentStage');
    const matches = await matchesOf(stage);
    const first = teams[matches[0].home];
    assert.equal((await first.submit(`K${stage}`)).data.error.code, 'SUBMISSION_CLOSED', 'closed during the VS introduction');
    ahead(10_500);
    await keepAlive();
    const outsider = ids.find((id) => !matches.some((match) => [match.home, match.away].includes(id)));
    if (outsider) assert.equal((await teams[outsider].submit(`K${stage}`)).data.error.code, 'SUBMISSION_CLOSED', 'only the teams of this stage play');
    // In the first stage, the first match stays tied at zero.
    for (const match of matches.slice(stage === 0 ? 1 : 0)) assert.equal((await teams[match.home].submit(`K${stage}`)).status, 202);
    while ((await live.settle('accepted')).length);
    if (stage === 1) {
      await admin.command('competition', 'pauseTournamentStage');
      assert.equal((await teams[matches[0].away].submit('K1')).data.error.code, 'PAUSED');
      ahead(60_000);
      await admin.command('competition', 'resumeTournamentStage');
    }
    // The deadline alone closes the stage and publishes the results.
    ahead(30 * 60_000 + 1000);
    await keepAlive();
    if (stage === 0) {
      const { id, home, away } = matches[0];
      assert.equal(Object.hasOwn(tournament().results, id), false);
      await assert.rejects(admin.command('competition', 'startTournamentStage'), /previous stage/);
      await admin.command('competition', 'startSuddenDeath', 'SD1');
      const attemptId = tournament().sessions[0].suddenDeaths[0].id;
      const early = await teams[away].submit('SD1', { phase: 'sudden-death', attemptId });
      assert.equal(early.status, 202, JSON.stringify(early.data));
      ahead(1000);
      assert.equal((await teams[home].submit('SD1', { phase: 'sudden-death', attemptId })).status, 202);
      // Both are right and the later one is judged first: the first received wins.
      const { data: { jobs } } = await live.judge('claim', { count: 16 });
      for (const job of [...jobs].reverse()) await live.judge('complete', { id: job.id, lease: job.lease, result: live.result() });
      await keepAlive();
      assert.equal(tournament().suddenDeathWinners[id].winnerId, away);
    }
    for (const match of matches) assert.ok(Object.hasOwn(tournament().results, match.id), `${match.id} is confirmed`);
    if (stage === 6) opponent = matches[0].away;
  }

  await admin.command('competition', 'transition', 'endCompetition');
  await keepAlive();
  const { buildDoubleElimination } = await import('../frontend/src/features/bracket/doubleElimination.js');
  const { placements } = buildDoubleElimination(tournament().teams, tournament().results, tournament().suddenDeathWinners);
  assert.equal(admin.state.context.phase, 'completed');
  assert.equal(placements.filter(Boolean).length, 3);
  assert.equal(placements[1].id, opponent);
  const projector = live.client({ declaration });
  await projector.login('projector', env.PROJECTOR_PASSWORD);
  await projector.sync();
  assert.deepEqual(projector.state.tournament.results, tournament().results);
  assert.doesNotMatch(JSON.stringify(projector.state), /hiddenTests|return value|scrypt/);
});
