import { useCallback, useEffect, useState } from 'react';
import { Fingerprint } from 'lucide-react';
import logo from '../../assets/logos/c-ode-full-logo.svg';
import { BracketBoard } from './BracketPreview';
import { tournamentAdapter, demoTournamentAdapter, competitionAdapter, teamsAdapter, challengesAdapter, mockStorageError } from '../admin/sharedMock';
import { assignedStageChallenges, TOURNAMENT_STAGES } from '../admin/tournament/tournamentSchedule';
import { confirmedSeeds, demoChallenges, demoRankings } from '../admin/tournament/tournamentDemo';
import { StageEditor, MatchInspector } from '../admin/tournament/TournamentControl';
import { isMockRulesAdmin } from '../protocol/rulesRole';
import '../admin/Admin.css';
import '../admin/tournament/tournamentControl.css';
import './sharedBracket.css';

export default function SharedBracket() {
  const [, refresh] = useState(0);
  const [search, setSearch] = useState(() => window.location.search);
  const [editor, setEditor] = useState(null);
  const [matchId, setMatchId] = useState(null);
  const [error, setError] = useState('');
  const closeEditor = useCallback(() => setEditor(null), []);
  const closeMatch = useCallback(() => setMatchId(null), []);
  useEffect(() => {
    const update = () => refresh((value) => value + 1);
    const unsubscribe = [tournamentAdapter, demoTournamentAdapter, competitionAdapter, teamsAdapter, challengesAdapter].map((adapter) => adapter.subscribe(update));
    const sync = () => setSearch(window.location.search);
    window.addEventListener('popstate', sync);
    return () => { unsubscribe.forEach((fn) => fn()); window.removeEventListener('popstate', sync); };
  }, []);
  if (!import.meta.env.DEV) return <main>Bracket unavailable until an authorized tournament source is connected.</main>;
  const admin = isMockRulesAdmin(search, true);
  const demo = new URLSearchParams(search).get('demo') === '1';
  const adapter = demo ? demoTournamentAdapter : tournamentAdapter;
  const state = adapter.snapshot();
  const challenges = demo ? demoChallenges : challengesAdapter.publicList();
  const rankings = demo ? demoRankings : confirmedSeeds(competitionAdapter.snapshot(), teamsAdapter.list());
  const session = state.sessions.at(-1);
  const allMatches = state.bracket ? [...state.bracket.upper, ...state.bracket.lower].flatMap((round) => round.matches) : [];
  const match = allMatches.find((item) => item.id === matchId);
  const canConfirm = admin && match && session && TOURNAMENT_STAGES[session.index].matches.includes(match.id) && match.status !== 'finished' && session.status !== 'paused' && Date.now() >= session.endsAt;
  return <main className="bracket-preview"><div className="bp-wrap">
    <header className="bp-intro"><div className="bp-top"><img src={logo} alt="C-ODE" /></div><div className="bp-ref"><Fingerprint size={18} /> Investigation board &nbsp; / &nbsp; {demo ? 'Isolated demo' : 'Local mock tournament'}</div><h1>Tournament <span>bracket</span></h1><p>{state.teams.length} teams <i /> 28 case files <i /> 2 finals</p></header>
    {!demo && mockStorageError && <p className="sb-feedback" role="alert">{mockStorageError}</p>}
    {error && <p className="sb-feedback" role="alert">{error}</p>}
    {admin && !state.bracket && <div className="sb-actions"><button className="adm-button adm-button--primary" type="button" disabled={rankings.length !== 16} onClick={() => { try { adapter.seed(rankings); setError(''); } catch (err) { setError(err.message); } }}>Generate Bracket</button>{rankings.length !== 16 && <span>16 eligible teams with confirmed rankings are required.</span>}</div>}
    <section className="sb-stages" aria-label="Tournament stage configuration">{TOURNAMENT_STAGES.map((stage, index) => <div key={stage.name}>
      <span>Stage {index + 1} · {stage.name}</span>
      <small> {assignedStageChallenges(index, challenges, state.configs[index]).map((challenge) => challenge.title).join(', ') || 'No published challenges assigned'}</small>
      {admin && <button type="button" disabled={Boolean(state.sessions[index])} onClick={() => setEditor(index)}>Edit Stage {index + 1}</button>}
    </div>)}</section>
    {state.bracket ? <BracketBoard draw={state.bracket} roster={state.teams} onMatchSelect={(selected) => setMatchId(selected.id)} /> : <p className="sb-empty">{demo ? 'Generate the isolated demonstration bracket.' : 'The bracket is unavailable until 16 eligible Phase One rankings are confirmed and the bracket is generated.'}</p>}
    {editor !== null && admin && <StageEditor index={editor} config={state.configs[editor]} onClose={closeEditor} onSave={(config) => { adapter.configureStage(editor, config); setEditor(null); }} />}
    {match && <MatchInspector key={match.id} match={match} canConfirm={canConfirm} onClose={closeMatch} onConfirm={(scores) => { adapter.confirmResult(match.id, scores); setMatchId(null); }} />}
  </div></main>;
}
