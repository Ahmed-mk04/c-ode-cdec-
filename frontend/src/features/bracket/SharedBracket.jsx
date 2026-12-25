import { useCallback, useEffect, useState } from 'react';
import { Fingerprint } from 'lucide-react';
import logo from '../../assets/logos/c-ode-full-logo.svg';
import { BracketBoard } from './BracketPreview';
import { tournamentAdapter, demoTournamentAdapter, competitionAdapter, teamsAdapter, challengesAdapter, mockStorageError } from '../admin/sharedMock';
import { assignedStageChallenges, TOURNAMENT_STAGES } from '../admin/tournament/tournamentSchedule';
import { confirmedSeeds, demoChallenges, demoRankings } from '../admin/tournament/tournamentDemo';
import { MatchInspector } from '../admin/tournament/TournamentControl';
import { isMockRulesAdmin } from '../protocol/rulesRole';
import { OFFICIAL_RANKING_VERSION } from '../leaderboard-c-ode/sharedStandings';
import { unresolvedTies } from '../admin/tournament/suddenDeath';
import '../admin/Admin.css';
import '../admin/tournament/tournamentControl.css';
import './sharedBracket.css';
import { AVAILABLE, SIMULATION, wording } from '../../live/mode.js';

export default function SharedBracket() {
  const [, refresh] = useState(0);
  const [search, setSearch] = useState(() => window.location.search);
  const [matchId, setMatchId] = useState(null);
  const [error, setError] = useState('');
  const closeMatch = useCallback(() => setMatchId(null), []);
  useEffect(() => {
    const update = () => refresh((value) => value + 1);
    const unsubscribe = [tournamentAdapter, demoTournamentAdapter, competitionAdapter, teamsAdapter, challengesAdapter].map((adapter) => adapter.subscribe(update));
    const sync = () => setSearch(window.location.search);
    window.addEventListener('popstate', sync);
    return () => { unsubscribe.forEach((fn) => fn()); window.removeEventListener('popstate', sync); };
  }, []);
  if (!AVAILABLE) return <main>Bracket unavailable until an authorized tournament source is connected.</main>;
  const admin = isMockRulesAdmin(search, true);
  const demo = SIMULATION && new URLSearchParams(search).get('demo') === '1';
  const adapter = demo ? demoTournamentAdapter : tournamentAdapter;
  const state = adapter.snapshot();
  const challenges = demo ? demoChallenges : challengesAdapter.publicList();
  const rankings = demo ? demoRankings : confirmedSeeds(competitionAdapter.snapshot(), teamsAdapter.list());
  const competitionState = competitionAdapter.snapshot();
  const eligibleCount = teamsAdapter.list().filter((team) => team.account === 'Enabled').length;
  const legacyRankings = !demo && competitionState.confirmedPhaseOneRankings &&
    (competitionState.confirmedPhaseOneRankings.length !== eligibleCount ||
      competitionState.confirmedPhaseOneRankings.some((entry) => entry.rankingVersion !== OFFICIAL_RANKING_VERSION));
  const session = state.sessions.at(-1);
  const allMatches = state.bracket ? [...state.bracket.upper, ...state.bracket.lower].flatMap((round) => round.matches) : [];
  const match = allMatches.find((item) => item.id === matchId);
  const matchStage = match && TOURNAMENT_STAGES.findIndex((stage) => stage.matches.includes(match.id));
  const matchSession = match && state.sessions.find((item) => item.index === matchStage);
  const outcome = match && matchSession?.matchOutcomes?.[match.id];
  let officialScores = null;
  let scoreError = '';
  if (!demo && match && matchSession) {
    try { officialScores = competitionAdapter.matchScores(match.id); } catch (err) { scoreError = err.message; }
  }
  const canConfirm = admin && match && session && !session.lifecycle && TOURNAMENT_STAGES[session.index].matches.includes(match.id) && match.status !== 'finished' && session.status !== 'paused' && Date.now() >= session.endsAt;
  return <main className="bracket-preview"><div className="bp-wrap">
    <header className="bp-intro"><div className="bp-top"><img src={logo} alt="C-ODE" /></div><div className="bp-ref"><Fingerprint size={18} /> Investigation board &nbsp; / &nbsp; {demo ? 'Isolated demo' : wording('Local mock tournament', 'Official tournament')}</div><h1>Tournament <span>bracket</span></h1><p>{state.teams.length} teams <i /> 28 case files <i /> 2 finals</p></header>
    {!demo && mockStorageError && <p className="sb-feedback" role="alert">{mockStorageError}</p>}
    {error && <p className="sb-feedback" role="alert">{error}</p>}
    {unresolvedTies(state).length > 0 && <p className="sb-feedback" role="status">SUDDEN DEATH REQUIRED · {unresolvedTies(state).join(', ')}{admin && ' · Start Sudden Death in Competition Control.'}</p>}
    {admin && !state.bracket && <div className="sb-actions"><button className="adm-button adm-button--primary" type="button" disabled={rankings.length !== 16} onClick={async () => { try { await adapter.seed(rankings); setError(''); } catch (err) { setError(err.message); } }}>Generate Bracket</button>{rankings.length !== 16 && <span>{legacyRankings ? 'Legacy rankings require explicit re-confirmation in Competition Control before bracket generation.' : '16 eligible teams with confirmed rankings are required.'}</span>}</div>}
    <section className="sb-stages" aria-label="Tournament stage configuration">{TOURNAMENT_STAGES.map((stage, index) => <div key={stage.name}>
      <span>Stage {index + 1} · {stage.name}</span>
      <small> {assignedStageChallenges(index, challenges, state.configs[index]).map((challenge) => challenge.title).join(', ') || 'No published challenges assigned'}</small>
    </div>)}</section>
    <p>Knockout Round Duration: {state.knockoutRoundDurationMinutes ? `${state.knockoutRoundDurationMinutes} minutes for each stage` : 'Configure in Competition Control'}</p>
    {state.bracket ? <BracketBoard draw={state.bracket} roster={state.teams} onMatchSelect={(selected) => setMatchId(selected.id)} /> : <p className="sb-empty">{demo ? 'Generate the isolated demonstration bracket.' : 'The bracket is unavailable until 16 eligible Phase One rankings are confirmed and the bracket is generated.'}</p>}
    {match && <MatchInspector key={match.id} match={match} outcome={outcome} canConfirm={canConfirm} onClose={closeMatch} officialScores={outcome?.scores ?? officialScores} scoreError={scoreError} onAdjust={admin && !demo && matchSession && matchSession.status !== 'ended' && matchStage === session?.index && match.status !== 'finished' ? (teamId, amount, reason) => competitionAdapter.adjustMatch(match.id, teamId, amount, reason) : null} onConfirm={async (scores) => { await adapter.confirmResult(match.id, scores); setMatchId(null); }} />}
  </div></main>;
}
