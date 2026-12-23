import { useEffect, useState } from 'react';
import { Activity, ArrowRight, Clock3, Radio, Send, ShieldCheck, Swords, Users } from 'lucide-react';
import { ConfirmDialog } from '../AdminUI';
import './competitionControl.css';
import { assignedStageChallenges, TOURNAMENT_STAGES } from '../tournament/tournamentSchedule';
import { canFinishCompetition, participantOpeningReady } from './competitionMock';
import { resolveWave } from '../challenges/waveAssignment';
import { competitionClock } from './competitionClock';
import { formatClock } from '../../arena-editor/scoring';

const stages = [
  ['preparation', 'Preparation'],
  ['waiting', 'Waiting Room'],
  ['opening', 'Cinematic Opening'],
  ['phase-one', 'Phase One'],
  ['phase-one-ended', 'Phase One Results'],
  ['knockout', 'Knockout Tournament'],
  ['completed', 'Competition Finished'],
];
const stageKey = (phase) => ({ 'opening-complete': 'opening', 'phase-one-paused': 'phase-one' }[phase] || phase);
const phaseLabel = (phase) => ({ 'opening-complete': 'Cinematic Opening', 'phase-one-paused': 'Phase One · Paused' }[phase] || stages.find(([id]) => id === phase)?.[1] || phase);

export default function CompetitionControl({ adapter, teams, challenges, tournamentChallenges, onChange, onNavigate, unified = false, sharedTournament }) {
  const [revision, setRevision] = useState(0);
  const [announcement, setAnnouncement] = useState('');
  const [dialog, setDialog] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const state = adapter.snapshot();
  void revision;
  const currentStage = stages.findIndex(([id]) => id === stageKey(state.phase));
  const availableChallenges = challenges.filter((challenge) => challenge.phase !== 'knockout' &&
    challenge.status === 'published' && resolveWave(challenge, state.waves).wave?.unlocked).length;
  const nextWave = !unified && state.waves.find((wave) => !wave.unlocked);
  const tournament = unified ? sharedTournament : state.tournament;
  const session = tournament?.sessions.at(-1);
  const nextIndex = tournament?.sessions.length ?? 0;
  const stageDone = session && TOURNAMENT_STAGES[session.index].matches.every((id) => Object.hasOwn(tournament.results, id));
  const active = session && (session.status === 'paused' || (session.status === 'running' && now < session.endsAt));
  const remaining = session ? session.status === 'paused' ? session.remainingMs : Math.max(0, session.endsAt - now) : 0;
  const clock = competitionClock(state, now, tournament);
  const runningMatch = state.phase === 'knockout' && active && (session.status === 'paused' || now >= session.matchStart);
  const nextStage = TOURNAMENT_STAGES[nextIndex];
  const startable = !active && (!session || stageDone) && nextStage && tournament?.configs[nextIndex] &&
    assignedStageChallenges(nextIndex, challenges, tournament.configs[nextIndex]).length > 0 && tournament.bracket;
  const elapsedPercent = clock?.durationMs > 0 ? Math.min(100, Math.max(0, Math.floor((1 - clock.remainingMs / clock.durationMs) * 100))) : 0;
  const perform = async (action, message = '') => {
    try { await action(); setRevision((value) => value + 1); onChange(); setError(''); setNotice(message); setDialog(null); }
    catch (err) { setError(err.message); setDialog(null); }
  };
  const transition = (action, title, description) => setDialog({ title, description, action: () => adapter.transition(action, { shared: unified, participantOpening: unified }), confirmLabel: 'Confirm mock action' });
  const primary = (text, action, disabled = false) => <button type="button" className="adm-button adm-button--primary cc-primary" disabled={disabled} onClick={action}>{text}<ArrowRight size={15} /></button>;
  const confirm = (title, action) => setDialog({ title, description: 'This changes only the shared development mock.', action, confirmLabel: 'Confirm mock action' });
  return <section className="cc-page">
    <header className="cc-heading"><div><p>COMMAND // COMPETITION</p><h1>Competition Control</h1><span>Mission command · session-only simulation</span></div><span className="cc-mock"><span /> MOCK SYSTEM</span></header>
    {!unified && <div className="cc-command-actions" role="group" aria-label="Tournament mock source">
      <button type="button" className="adm-button" aria-pressed={state.tournamentMode === 'shared'} onClick={() => perform(() => adapter.setTournamentMode('shared'))}>Shared tournament</button>
      <button type="button" className="adm-button" aria-pressed={state.tournamentMode === 'demo'} onClick={() => perform(() => adapter.setTournamentMode('demo'))}>Isolated demo tournament</button>
    </div>}
    {error && <div className="cc-feedback cc-feedback--error" role="alert">{error}</div>}
    {notice && <div className="cc-feedback" role="status">{notice}</div>}
    <div className="cc-overview">
      <section className="cc-hero">
        <div className="cc-hero-top"><span><Radio size={15} /> COMPETITION STATUS</span><span className={`cc-phase-tag ${state.phase === 'phase-one' ? 'is-active' : ''}`}><i /> {state.phase === 'phase-one' ? 'ACTIVE · MOCK' : 'SIMULATION'}</span></div>
        <h2>{phaseLabel(state.phase)}</h2>
        {unified && state.phase === 'knockout' && <p>{session ? `Stage ${session.index + 1} · ${TOURNAMENT_STAGES[session.index].name}` : 'No active tournament stage'}</p>}
        <p>Shared local mock state · no live commands</p>
        <div className="cc-countdown"><div><span>COMPETITION COUNTDOWN</span><strong role="timer" aria-label={!clock ? 'Competition countdown inactive' : clock.paused ? 'Competition countdown paused' : 'Competition countdown'}>{clock ? formatClock(clock.remainingMs) : '--:--:--'}</strong></div>
          {unified && (state.phase === 'phase-one' || state.phase === 'phase-one-paused' || runningMatch)
            ? <button type="button" className="adm-button" onClick={() => runningMatch
              ? confirm(clock.paused ? 'Resume stage?' : 'Pause stage?', () => clock.paused ? adapter.resumeTournamentStage(true) : adapter.pauseTournamentStage(true))
              : transition(state.phase === 'phase-one-paused' ? 'resume' : 'pause', state.phase === 'phase-one-paused' ? 'Resume Phase One?' : 'Pause Phase One?', 'This updates the shared mock countdown.')}>{clock?.paused || state.phase === 'phase-one-paused' ? 'Resume' : 'Pause'}</button>
            : <Clock3 size={27} />}</div>
        <div className="cc-progress-heading"><span>TIME PROGRESS</span><span>{clock ? `${elapsedPercent}%${clock.paused ? ' · PAUSED' : ''}` : 'INACTIVE'}</span></div>
        <div className="cc-progress" aria-label={clock ? `Elapsed time: ${elapsedPercent}%` : 'Time progress unavailable'}><span style={{ width: `${elapsedPercent}%` }} /></div>
        <p className="cc-time-note">Mock timing only. Competition Control owns the phase transitions.</p>
      </section>
      <section className="cc-command"><div className="cc-section-title"><span><ShieldCheck size={17} /></span><div><h2>Mission controls</h2><p>Available for the current state</p></div></div>
        {unified ? <div className="cc-command-content">
          {state.phase === 'preparation' && primary('Open Waiting Room', () => transition('openWaiting', 'Open Waiting Room?', 'Teams will see the shared Waiting Room.'))}
          {state.phase === 'waiting' && primary('Play Opening', () => transition('playOpening', 'Play Opening?', 'Play the participant opening on Arena and Waiting Room.'))}
          {(state.phase === 'opening' || state.phase === 'opening-complete') && <div className="cc-command-actions">
            {primary('Start Phase One', () => transition('startPhaseOne', 'Start Phase One?', 'Start the shared mock countdown.'), state.phase === 'opening' && !participantOpeningReady(state, now))}
            {Number.isFinite(state.participantOpeningAt) && <button className="adm-button" type="button" onClick={() => transition('returnToWaiting', 'Return to Waiting Room?', 'Leave the opening without changing competition records.')}>Return to Waiting Room</button>}
            {state.phase === 'opening' && state.participantOpeningAt == null && primary('Confirm Opening Complete', () => transition('completeOpening', 'Confirm Opening Complete?', 'Acknowledge the existing legacy opening.'))}
          </div>}
          {(state.phase === 'phase-one' || state.phase === 'phase-one-paused') && primary('End Phase One', () => transition('endPhaseOne', 'End Phase One?', 'Close Phase One case access.'), state.phase === 'phase-one-paused')}
          {state.phase === 'phase-one-ended' && <div className="cc-command-actions">
            {!state.confirmedPhaseOneRankings && primary('Confirm Phase One rankings', () => confirm('Confirm Phase One rankings?', () => adapter.confirmPhaseOneRankings()))}
            {primary('Prepare Tournament', () => transition('beginKnockout', 'Prepare Tournament?', 'Move to the knockout phase.'))}
          </div>}
          {state.phase === 'knockout' && <div className="cc-command-actions">
            {active ? primary('End Stage', () => confirm('End Stage?', () => adapter.endTournamentStage(true)), !runningMatch)
              : nextStage && primary(`Start Stage ${nextIndex + 1}`, () => confirm(`Start Stage ${nextIndex + 1}?`, () => adapter.startTournamentStage(challenges, true)), !startable)}
            {!active && !startable && !canFinishCompetition(tournament) && <button className="adm-button" type="button" onClick={() => onNavigate('tournament')}>Open Bracket</button>}
            {!nextStage && primary('Finish Competition', () => transition('endCompetition', 'Finish Competition?', 'Close the competition after confirmed final results.'), !canFinishCompetition(tournament))}
          </div>}
          {state.phase === 'completed' && <p>Competition finished. Final records remain available.</p>}
        </div> : <div className="cc-command-content">
          {state.phase === 'preparation' && <><p>Prepare the simulated waiting room for teams.</p>{primary('Open Waiting Room', () => transition('openWaiting', 'Open waiting room?', 'This changes the local mock state only.'))}</>}
          {state.phase === 'waiting' && <><p>Advance the local competition simulation independently of the projector.</p>{primary('Mark opening started', () => transition('playOpening', 'Mark opening started?', 'This changes only local mock competition state.'))}</>}
          {state.phase === 'opening' && <><p>Record completion independently of presentation playback.</p>{primary('Mark opening complete', () => transition('completeOpening', 'Mark opening complete?', 'This changes only local mock competition state.'))}</>}
          {state.phase === 'opening-complete' && <><p>Simulated opening acknowledged. Phase One is ready.</p>{primary('Start Phase One', () => transition('startPhaseOne', 'Start Phase One?', 'This starts the shared local mock countdown and enables Wave unlocks.'))}</>}
          {state.phase === 'phase-one' && <><p>Phase One is active in the local simulation.</p><div className="cc-command-actions">{primary('Pause', () => transition('pause', 'Pause Phase One?', 'No authoritative timer or live sessions are affected.'))}{nextWave && <button type="button" className="adm-button" onClick={() => setDialog({ title: 'Unlock next wave?', description: `${nextWave.name} will become available in the local preview. Unlocking does not start point decay.`, confirmLabel: 'Unlock mock wave', action: () => adapter.unlockWave(nextWave.id) })}>Unlock Next Wave</button>}<button type="button" className="adm-button cc-danger" onClick={() => transition('endPhaseOne', 'End Phase One?', 'This advances the local mock to Phase One Results. No live competition is affected.')}>End Phase One</button></div>{nextWave && <small>Next: {nextWave.name}</small>}</>}
          {state.phase === 'phase-one-paused' && <><p>Phase One is paused in the local simulation.</p>{primary('Resume', () => transition('resume', 'Resume Phase One?', 'No authoritative timer or live sessions are affected.'))}</>}
          {state.phase === 'phase-one-ended' && <><p>Phase One has ended in the mock. Confirm rankings before presenting the leader.</p>{!state.confirmedPhaseOneRankings && primary('Confirm Phase One rankings', () => setDialog({ title: 'Confirm rankings?', description: 'Freeze the current local mock rankings for the leader reveal and tournament seeding.', confirmLabel: 'Confirm mock rankings', action: () => adapter.confirmPhaseOneRankings() }))}{primary('Prepare Tournament', () => transition('beginKnockout', 'Prepare tournament?', 'This moves the local mock to Knockout Tournament.'))}</>}
          {state.phase === 'knockout' && <><p>{state.tournamentMode === 'demo' ? 'Isolated demo tournament' : 'Shared mock tournament'} · {session ? `Stage ${session.index + 1}: ${TOURNAMENT_STAGES[session.index].name}` : 'No stage started'}</p>
            {session && <small>{session.status === 'paused' ? 'Paused' : active ? 'Running' : 'Finished'} · {Math.ceil(remaining / 1000)} seconds remaining</small>}
            {active ? <div className="cc-command-actions"><button type="button" className="adm-button" onClick={() => setDialog({ title: session.status === 'paused' ? 'Resume stage?' : 'Pause stage?', description: 'This changes only the local mock timer.', confirmLabel: 'Confirm mock action', action: () => session.status === 'paused' ? adapter.resumeTournamentStage() : adapter.pauseTournamentStage() })}>{session.status === 'paused' ? 'Resume Stage' : 'Pause Stage'}</button><button type="button" className="adm-button cc-danger" onClick={() => setDialog({ title: 'End stage?', description: 'This ends the local mock timer early.', confirmLabel: 'End mock stage', action: () => adapter.endTournamentStage() })}>End Stage</button></div> : session && !stageDone ? <><p>Confirm every match result in Tournament Control before advancing.</p>{primary('Open Tournament Control', () => onNavigate('tournament'))}</> : nextIndex >= TOURNAMENT_STAGES.length ? <p>All seven stages are complete. The projector operates locally.</p> : !tournament?.bracket || !tournament?.configs[nextIndex] ? <><p>Generate the bracket and configure stage {nextIndex + 1} in Tournament Control.</p>{primary('Open Tournament Control', () => onNavigate('tournament'))}</> : <><p>Next: {TOURNAMENT_STAGES[nextIndex].name}</p>{primary(`Start Stage ${nextIndex + 1}`, () => setDialog({ title: `Start stage ${nextIndex + 1}?`, description: 'Start the configured local mock timer independently of presentations.', confirmLabel: 'Start mock stage', action: () => adapter.startTournamentStage(tournamentChallenges) }))}</>}</>}
          {state.phase === 'completed' && <><p>The mock competition is finished. View results in Leaderboard Management.</p>{primary('View Final Results', () => onNavigate('leaderboard'))}</>}
        </div>}
      </section>
    </div>
    {!unified && <div className="cc-stats">
      <div><span><Users size={17} /> CONNECTED TEAMS</span><strong>{teams.filter((team) => team.connection === 'Connected').length}</strong><small>Simulated connections</small></div>
      <div><span><Swords size={17} /> UNLOCKED CHALLENGES</span><strong>{availableChallenges}</strong><small>Published in unlocked waves</small></div>
      <div><span><Activity size={17} /> SUBMISSIONS</span><strong>{state.submissions.length}</strong><small>Shared mock submissions</small></div>
    </div>}
    <div className="cc-bottom">
      {unified ? <section className="cc-panel"><div className="cc-panel-head"><div><p>TEAM ACCESS</p><h2>Participant controls</h2></div></div>
        <div className="cc-command-actions">
          <button type="button" className="adm-button" onClick={() => perform(() => adapter.setParticipantMusicMuted(!state.participantMusicMuted))}>{state.participantMusicMuted ? 'Enable participant music' : 'Mute participant music'}</button>
          <button type="button" className="adm-button" onClick={() => perform(() => adapter.setPracticeEnabled(!state.practiceEnabled))}>{state.practiceEnabled ? 'Disable Practice Mode' : 'Enable Practice Mode'}</button>
        </div><p>Music policy: {state.participantMusicMuted ? 'Muted globally' : 'Allowed, subject to team mute'}. No participant background track is configured.</p>
      </section> : <section className="cc-panel"><div className="cc-panel-head"><div><p>MISSION SEQUENCE</p><h2>Competition lifecycle</h2></div><span>SIMULATED</span></div><ol className="cc-timeline">{stages.map(([id, name], index) => <li key={id} className={index === currentStage ? 'is-current' : index < currentStage ? 'is-complete' : ''}><span className="cc-step-dot">{index < currentStage ? '✓' : String(index + 1).padStart(2, '0')}</span><div><strong>{name}</strong><small>{index === currentStage ? 'CURRENT PHASE' : index < currentStage ? 'COMPLETED' : 'UPCOMING'}</small></div></li>)}</ol></section>}
      <section className="cc-panel cc-broadcast"><div className="cc-panel-head"><div><p>COMMUNICATIONS</p><h2>Announcement</h2></div><Radio size={18} /></div><p>Compose a message for the local mock. Nothing is sent to teams or devices.</p><form onSubmit={(event) => { event.preventDefault(); perform(() => { adapter.announce(announcement); setAnnouncement(''); }, 'Announcement recorded locally.'); }}><label htmlFor="cc-announcement">MESSAGE</label><textarea id="cc-announcement" value={announcement} onChange={(event) => setAnnouncement(event.target.value)} placeholder="Enter an announcement..." /><button type="submit" className="adm-button adm-button--primary" disabled={!announcement.trim()}><Send size={14} /> Broadcast</button></form>{state.announcement && <div className="cc-latest"><span>LATEST MOCK ANNOUNCEMENT</span><p>{state.announcement}</p></div>}</section>
    </div>
    {dialog && <ConfirmDialog title={dialog.title} description={dialog.description} confirmLabel={dialog.confirmLabel} note="Local simulation only. No commands are sent to devices." onClose={() => setDialog(null)} onConfirm={() => perform(dialog.action)} />}
  </section>;
}
