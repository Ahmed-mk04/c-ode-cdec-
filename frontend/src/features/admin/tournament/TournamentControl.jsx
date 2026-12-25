import { useCallback, useState } from 'react';
import { ConfirmDialog, Modal } from '../AdminUI';
import { BracketBoard } from '../../bracket/BracketPreview';
import { TOURNAMENT_STAGES } from './tournamentSchedule';
import { confirmedSeeds, demoChallenges, demoRankings } from './tournamentDemo';
import './tournamentControl.css';

export function StageEditor({ index, config, onClose, onSave }) {
  const [duration, setDuration] = useState(config?.durationMinutes?.toString() || '');
  const [error, setError] = useState('');
  const save = (event) => { event.preventDefault(); try { onSave({ durationMinutes: duration === '' ? NaN : Number(duration) }); } catch (err) { setError(err.message); } };
  return <Modal title={`Edit stage ${index + 1}`} onClose={onClose}><form onSubmit={save}><div className="adm-modal__body">
    <label className="tc-field"><span>STAGE DURATION (MINUTES)</span><input type="number" min="1" step="1" value={duration} onChange={(event) => setDuration(event.target.value)} /></label>
    {error && <p role="alert" className="tc-error">{error}</p>}
  </div><footer><button type="button" className="adm-button" onClick={onClose}>Cancel</button><button className="adm-button adm-button--primary" type="submit">Save Changes</button></footer></form></Modal>;
}

export function MatchInspector({ match, canConfirm, onClose, onConfirm, officialScores, scoreError, onAdjust, outcome }) {
  const [home, setHome] = useState('');
  const [away, setAway] = useState('');
  const [error, setError] = useState('');
  const [teamId, setTeamId] = useState(match.home.team?.id || '');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [pending, setPending] = useState(false);
  return <Modal title={`Match ${match.id}`} onClose={onClose}><form onSubmit={async (event) => { event.preventDefault(); try { await onConfirm([home.trim() ? Number(home) : NaN, away.trim() ? Number(away) : NaN]); } catch (err) { setError(err.message); } }}><div className="adm-modal__body"><p>{match.home.team?.name || 'Awaiting qualification'} vs {match.away.team?.name || 'Awaiting qualification'}</p><p>Status: {match.status === 'finished' ? `Confirmed · ${match.home.score} – ${match.away.score}` : 'Upcoming or in progress'}</p>
    {officialScores && <p>Official match score: {officialScores[0]} – {officialScores[1]}</p>}
    {outcome?.status === 'TIE_BREAKER_REQUIRED' && <p role="status">SUDDEN DEATH REQUIRED — no team advances until a valid Accepted submission resolves the tie.</p>}
    {match.status === 'finished' && <p>Winner: {match.qualified?.name} · Loser: {match.loser?.name}</p>}
    {scoreError && <p role="alert">{scoreError}</p>}
    {onAdjust && <div className="tc-fields"><label className="tc-field"><span>TEAM</span><select aria-label="Adjustment team" value={teamId} onChange={(event) => setTeamId(event.target.value)}><option value={match.home.team.id}>{match.home.team.name}</option><option value={match.away.team.id}>{match.away.team.name}</option></select></label><label className="tc-field"><span>POINT ADJUSTMENT</span><input aria-label="Match adjustment points" type="number" value={amount} onChange={(event) => setAmount(event.target.value)} /></label><label className="tc-field"><span>REASON</span><input aria-label="Match adjustment reason" value={reason} onChange={(event) => setReason(event.target.value)} /></label><button type="button" className="adm-button" disabled={pending} onClick={async () => { setPending(true); try { await onAdjust(teamId, Number(amount), reason); setAmount(''); setReason(''); setError(''); } catch (err) { setError(err.message); } finally { setPending(false); } }}>Save match adjustment</button></div>}
    {canConfirm && <div className="tc-fields"><label className="tc-field"><span>HOME SCORE</span><input type="number" value={home} onChange={(event) => setHome(event.target.value)} /></label><label className="tc-field"><span>AWAY SCORE</span><input type="number" value={away} onChange={(event) => setAway(event.target.value)} /></label></div>}{error && <p role="alert" className="tc-error">{error}</p>}</div><footer><button type="button" className="adm-button" onClick={onClose}>Close</button>{canConfirm && <button type="submit" className="adm-button adm-button--primary">Confirm Results</button>}</footer></form></Modal>;
}

export default function TournamentControl({ adapter, demoAdapter, competitionAdapter, teams, challenges }) {
  const [revision, setRevision] = useState(0);
  const [editor, setEditor] = useState(null);
  const [match, setMatch] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  const closeEditor = useCallback(() => setEditor(null), []);
  const closeMatch = useCallback(() => setMatch(null), []);
  const central = competitionAdapter.snapshot();
  const mode = central.tournamentMode;
  const currentAdapter = mode === 'demo' ? demoAdapter : adapter;
  const rankings = mode === 'demo' ? demoRankings : confirmedSeeds(central, teams);
  const stageChallenges = mode === 'demo' ? demoChallenges : challenges;
  const state = central.tournament;
  void revision;
  const session = state.sessions.at(-1);
  const run = (operation) => { try { operation(); setError(''); setConfirm(false); setRevision((value) => value + 1); } catch (err) { setError(err.message); setConfirm(false); } };
  const complete = (index) => TOURNAMENT_STAGES[index].matches.every((id) => Object.hasOwn(state.results, id));
  const eligible = match && session && TOURNAMENT_STAGES[session.index].matches.includes(match.id) && match.status !== 'finished' && session.status !== 'paused' && Date.now() >= session.endsAt;
  return <section className="tc-page"><header className="tc-head"><div><p>TOURNAMENT // SIMULATION</p><h1>Tournament Control</h1><span>Organization, stage configuration and result monitoring · local mock</span></div><b>NO LIVE CONNECTION</b></header>
    {error && <p className="tc-error" role="alert">{error}</p>}
    <div className="tc-mode" role="group" aria-label="Tournament preview source">{[['demo', 'Isolated demo'], ['shared', 'Shared rankings']].map(([value, text]) => <button key={value} type="button" className="adm-button" aria-pressed={mode === value} onClick={() => run(() => competitionAdapter.setTournamentMode(value))}>{text}</button>)}<span>{mode === 'demo' ? 'Fictional teams and challenges · never changes shared records' : 'Shared mock data · confirmed rankings required'}</span></div>
    {!state.teams.length ? <section className="tc-panel"><h2>Phase One seeding preview</h2><p>{mode === 'demo' ? 'Sample confirmed rankings for this isolated scenario.' : 'Confirmed rankings for 16 eligible teams are required.'}</p>{rankings.length ? <><div className="tc-seeds">{rankings.map((team, index) => <div key={team.id}><b>#{index + 1}</b><span>{team.name}</span><small>{team.points.toLocaleString()} pts</small></div>)}</div><button className="adm-button adm-button--primary" type="button" onClick={() => setConfirm(true)}>Generate Bracket</button></> : <p className="tc-empty">Confirmed rankings are unavailable. Use the isolated demo to preview the bracket.</p>}</section> : <>
      <section className="tc-panel"><h2>Stage schedule</h2><p>Configure each stage here. Competition Control manages all operational actions.</p><ol className="tc-stages">{TOURNAMENT_STAGES.map((stage, index) => <li key={stage.name}><b>{index + 1}</b><span>{stage.name}<small>{stage.matches.length} matches · {complete(index) ? 'Results confirmed' : state.sessions[index] ? 'Started' : 'Pending'} · {state.configs[index] ? `${state.configs[index].durationMinutes} min` : 'Not configured'}</small></span><button type="button" className="adm-button tc-stage-edit" disabled={Boolean(state.sessions[index])} onClick={() => setEditor(index)}>Edit</button></li>)}</ol></section>
      <div className="tc-admin-board bracket-preview"><div className="bp-wrap"><BracketBoard draw={state.bracket} roster={state.teams} onMatchSelect={setMatch} /></div></div>
    </>}
    {editor !== null && <StageEditor index={editor} config={state.configs[editor]} challenges={stageChallenges} onClose={closeEditor} onSave={(config) => { currentAdapter.configureStage(editor, config, stageChallenges); setEditor(null); setRevision((value) => value + 1); }} />}
    {match && <MatchInspector key={match.id} match={match} canConfirm={eligible} onClose={closeMatch} onConfirm={(scores) => { currentAdapter.confirmResult(match.id, scores); setMatch(null); setRevision((value) => value + 1); }} />}
    {confirm && <ConfirmDialog title="Generate bracket?" description="The displayed ranking order will be fixed for this local preview." confirmLabel="Generate Bracket" onClose={() => setConfirm(false)} onConfirm={() => run(() => currentAdapter.seed(rankings))} />}
  </section>;
}
