import { useEffect, useState } from 'react';
import { Activity, ArrowRight, Clock3, Radio, ShieldCheck, Swords, Users } from 'lucide-react';
import { ConfirmDialog } from '../AdminUI';
import './competitionControl.css';
import { assignedStageChallenges, TOURNAMENT_STAGES } from '../tournament/tournamentSchedule';
import { canFinishCompetition } from './competitionMock';
import { resolveWave } from '../challenges/waveAssignment';
import { competitionClock } from './competitionClock';
import { formatClock } from '../../arena-editor/scoring';
import { OFFICIAL_RANKING_VERSION } from '../../leaderboard-c-ode/sharedStandings';
import { tournamentAdapter } from '../sharedMock';
import { unresolvedTies } from '../tournament/suddenDeath';
import { wording } from '../../../live/mode.js';

const stages = [
  ['preparation', 'Preparation'],
  ['phase-one', 'Phase One'],
  ['phase-one-ended', 'Phase One Results'],
  ['knockout', 'Knockout Tournament'],
  ['completed', 'Competition Finished'],
];
const stageKey = (phase) => ({ 'phase-one-paused': 'phase-one' }[phase] || phase);
const phaseLabel = (phase) => ({ 'phase-one-paused': 'Phase One · Paused' }[phase] || stages.find(([id]) => id === phase)?.[1] || phase);

export default function CompetitionControl({ adapter, teams, challenges, tournamentChallenges, onChange, onNavigate, unified = false, sharedTournament }) {
  const [revision, setRevision] = useState(0);
  const [dialog, setDialog] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [now, setNow] = useState(Date.now());
  const [durationHours, setDurationHours] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [roundHours, setRoundHours] = useState('');
  const [roundMinutes, setRoundMinutes] = useState('');
  const [deathMinutes, setDeathMinutes] = useState('');
  const [deathChallenge, setDeathChallenge] = useState('');
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const state = adapter.snapshot();
  void revision;
  const currentStage = stages.findIndex(([id]) => id === stageKey(state.phase));
  const availableChallenges = challenges.filter((challenge) => challenge.phase !== 'knockout' &&
    challenge.status === 'published' && resolveWave(challenge, state.waves).wave?.unlocked).length;
  const nextWave = !unified && state.waves.find((wave) => !wave.unlocked);
  const tournament = unified ? sharedTournament : state.tournament;
  const session = tournament?.sessions.at(-1);
  const tiedMatches = unresolvedTies(tournament);
  const deathAttempt = session?.suddenDeaths?.at(-1);
  const deathActive = deathAttempt && ['running', 'paused'].includes(deathAttempt.status);
  const deathChoices = challenges.filter((challenge) => challenge.phase === 'sudden-death' &&
    challenge.status === 'published' && !session?.suddenDeaths?.some((attempt) => attempt.challengeId === challenge.id));
  const nextIndex = tournament?.sessions.length ?? 0;
  const stageDone = session && TOURNAMENT_STAGES[session.index].matches.every((id) => Object.hasOwn(tournament.results, id));
  const active = session && (session.status === 'paused' || (session.status === 'running' && now < session.endsAt));
  const remaining = session ? session.status === 'paused' ? session.remainingMs : Math.max(0, session.endsAt - now) : 0;
  const clock = competitionClock(state, now, tournament);
  const eligibleCount = teams.filter((team) => team.account === 'Enabled').length;
  const legacyRankings = state.confirmedPhaseOneRankings &&
    (state.confirmedPhaseOneRankings.length !== eligibleCount ||
      state.confirmedPhaseOneRankings.some((entry) => entry.rankingVersion !== OFFICIAL_RANKING_VERSION)) &&
    !tournament?.bracket;
  const configuredHours = Math.floor((state.phaseOneDurationMinutes || 120) / 60);
  const configuredMinutes = (state.phaseOneDurationMinutes || 120) % 60;
  const activeMatch = state.phase === 'knockout' && active;
  const runningMatch = activeMatch && session.introRemainingMs == null && (session.status === 'paused' || now >= session.matchStart);
  const nextStage = TOURNAMENT_STAGES[nextIndex];
  const stageConfig = nextStage ? tournament?.configs[nextIndex] : null;
  const stageChallenges = nextStage
    ? assignedStageChallenges(nextIndex, challenges, stageConfig || {})
    : [];
  const prerequisites = nextStage ? [
    !tournament?.bracket ? 'Generate the shared 16-team bracket in Bracket first.' : '',
    !tournament?.knockoutRoundDurationMinutes ? 'Choose and save the Knockout Round Duration in Competition Control.' : '',
    !stageChallenges.length ? 'Publish and assign at least one challenge to this stage in ADMIN Arena.' : '',
    session && !stageDone ? 'Confirm every result from the current stage before advancing.' : '',
  ].filter(Boolean) : [];
  const startable = !active && (!session || stageDone) && !prerequisites.length;
  const elapsedPercent = clock?.durationMs > 0 ? Math.min(100, Math.max(0, Math.floor((1 - clock.remainingMs / clock.durationMs) * 100))) : 0;
  const perform = async (action, message = '') => {
    try { await action(); setRevision((value) => value + 1); onChange(); setError(''); setNotice(message); setDialog(null); }
    catch (err) { setError(err.message); setDialog(null); }
  };
  const transition = (action, title, description) => setDialog({ title, description, action: () => adapter.transition(action, { shared: unified, participantOpening: unified }), confirmLabel: wording('Confirm mock action', 'Confirm') });
  const primary = (text, action, disabled = false) => <button type="button" className="adm-button adm-button--primary cc-primary" disabled={disabled} onClick={action}>{text}<ArrowRight size={15} /></button>;
  const confirm = (title, action) => setDialog({ title, description: wording('This changes only the shared development mock.', 'This applies immediately to every team.'), action, confirmLabel: wording('Confirm mock action', 'Confirm') });
  return <section className="cc-page">
    <header className="cc-heading"><div><p>COMMAND // COMPETITION</p><h1>Competition Control</h1><span>Mission command · {wording('session-only simulation', 'live competition')}</span></div><span className="cc-mock"><span /> {wording('MOCK SYSTEM', 'LIVE SYSTEM')}</span></header>
    {!unified && <div className="cc-command-actions" role="group" aria-label="Tournament mock source">
      <button type="button" className="adm-button" aria-pressed={state.tournamentMode === 'shared'} onClick={() => perform(() => adapter.setTournamentMode('shared'))}>Shared tournament</button>
      <button type="button" className="adm-button" aria-pressed={state.tournamentMode === 'demo'} onClick={() => perform(() => adapter.setTournamentMode('demo'))}>Isolated demo tournament</button>
    </div>}
    {error && <div className="cc-feedback cc-feedback--error" role="alert">{error}</div>}
    {notice && <div className="cc-feedback" role="status">{notice}</div>}
    {unified && <div className="cc-command-actions cc-reset-action">
      <button type="button" className="adm-button cc-danger" onClick={() => setDialog({
        title: 'Reset competition?',
        description: 'This permanently erases competition progress: scores, submissions, adjustments, solved states, wave unlocks, brackets, results, timers, presentations and contestant code drafts. Teams, challenges, tests, duration settings, scoring configuration, rules and audit history are preserved.',
        confirmLabel: 'Reset competition',
        action: async () => { await adapter.resetCompetition(); },
      })}>Reset Competition</button>
    </div>}
    {unified && <section className="cc-panel cc-duration-panel" aria-label="Phase One duration">
      <div className="cc-panel-head"><div><p>PHASE ONE TIMING</p><h2>Competition duration</h2></div><span>BEFORE START</span></div>
      <p>Configure the shared Phase One countdown before starting it. Knockout timing is configured separately below.</p>
      <div className="cc-command-actions">
        <label>Hours <input type="number" min="0" step="1" value={durationHours === '' ? configuredHours : durationHours} onChange={(event) => setDurationHours(event.target.value)} disabled={state.phase !== 'preparation'} /></label>
        <label>Minutes <input type="number" min="0" max="59" step="1" value={durationMinutes === '' ? configuredMinutes : durationMinutes} onChange={(event) => setDurationMinutes(event.target.value)} disabled={state.phase !== 'preparation'} /></label>
        <button type="button" className="adm-button" disabled={state.phase !== 'preparation'} onClick={() => perform(() => adapter.setPhaseOneDuration(Number(durationHours === '' ? configuredHours : durationHours), Number(durationMinutes === '' ? configuredMinutes : durationMinutes)), 'Phase One duration saved.')}>Save duration</button>
      </div>
    </section>}
    {unified && <section className="cc-panel cc-duration-panel" aria-label="Knockout Round Duration">
      <div className="cc-panel-head"><div><p>KNOCKOUT TIMING</p><h2>Knockout Round Duration</h2></div><span>{tournament?.sessions.length && !tournament?.durationConflict && tournament?.knockoutRoundDurationMinutes ? 'LOCKED' : 'CONFIGURATION'}</span></div>
      <p>All seven stages use this shared duration. Each stage receives a fresh countdown. Existing stage deadlines are unchanged.</p>
      {tournament?.durationConflict && <p role="alert">Existing stage durations differ. Choose a shared duration before starting the next stage.</p>}
      <div className="cc-command-actions">
        <label>Hours <input aria-label="Knockout duration hours" type="number" min="0" step="1" value={roundHours === '' ? Math.floor((tournament?.knockoutRoundDurationMinutes || 0) / 60) : roundHours} onChange={(event) => setRoundHours(event.target.value)} disabled={Boolean(tournament?.sessions.length && !tournament?.durationConflict && tournament?.knockoutRoundDurationMinutes)} /></label>
        <label>Minutes <input aria-label="Knockout duration minutes" type="number" min="0" max="59" step="1" value={roundMinutes === '' ? (tournament?.knockoutRoundDurationMinutes || 0) % 60 : roundMinutes} onChange={(event) => setRoundMinutes(event.target.value)} disabled={Boolean(tournament?.sessions.length && !tournament?.durationConflict && tournament?.knockoutRoundDurationMinutes)} /></label>
        <button type="button" className="adm-button" disabled={Boolean(tournament?.sessions.length && !tournament?.durationConflict && tournament?.knockoutRoundDurationMinutes)} onClick={() => perform(() => tournamentAdapter.setKnockoutRoundDuration(Number(roundHours === '' ? Math.floor((tournament?.knockoutRoundDurationMinutes || 0) / 60) : roundHours), Number(roundMinutes === '' ? (tournament?.knockoutRoundDurationMinutes || 0) % 60 : roundMinutes)), 'Knockout Round Duration saved.')}>Save duration</button>
      </div>
    </section>}
    {unified && <section className="cc-panel cc-duration-panel" aria-label="Sudden Death">
      <div className="cc-panel-head"><div><p>KNOCKOUT TIE-BREAKER</p><h2>Sudden Death</h2></div><span>{deathActive ? deathAttempt.status.toUpperCase() : 'CONFIGURATION'}</span></div>
      <div className="cc-command-actions">
        <label>Sudden Death Duration (minutes) <input type="number" min="1" step="1" value={deathMinutes === '' ? tournament?.suddenDeathDurationMinutes ?? 5 : deathMinutes} disabled={Boolean(deathActive)} onChange={(event) => setDeathMinutes(event.target.value)} /></label>
        <button type="button" className="adm-button" disabled={Boolean(deathActive)} onClick={() => perform(() => tournamentAdapter.setSuddenDeathDuration(Number(deathMinutes === '' ? tournament?.suddenDeathDurationMinutes ?? 5 : deathMinutes)), 'Sudden Death duration saved.')}>Save Sudden Death duration</button>
      </div>
      <p>First Accepted in official acceptance order wins. No points, penalties or decay. Verdicts use the {wording('existing simulated', 'official')} judge.</p>
      {tiedMatches.length > 0 && <p>SUDDEN DEATH REQUIRED · {tiedMatches.join(', ')}</p>}
      {deathActive ? <div className="cc-command-actions">
        <span role="timer">{formatClock(deathAttempt.status === 'paused' ? deathAttempt.remainingMs : Math.max(0, deathAttempt.endsAt - now))}</span>
        <button type="button" className="adm-button" onClick={() => confirm(deathAttempt.status === 'paused' ? 'Resume Sudden Death?' : 'Pause Sudden Death?', () => deathAttempt.status === 'paused' ? adapter.resumeSuddenDeath() : adapter.pauseSuddenDeath())}>{deathAttempt.status === 'paused' ? 'Resume Sudden Death' : 'Pause Sudden Death'}</button>
      </div> : tiedMatches.length > 0 && <div className="cc-command-actions">
        <label>Sudden Death challenge <select value={deathChoices.some((item) => item.id === deathChallenge) ? deathChallenge : ''} onChange={(event) => setDeathChallenge(event.target.value)}>
          <option value="">Choose a dedicated challenge</option>{deathChoices.map((challenge) => <option key={challenge.id} value={challenge.id}>{challenge.title} · {challenge.id}</option>)}
        </select></label>
        <button type="button" className="adm-button adm-button--primary" disabled={!deathChoices.some((item) => item.id === deathChallenge) || session?.lifecycle !== 'COMPLETED'} onClick={() => confirm('Start Sudden Death for all unresolved tied matches?', () => adapter.startSuddenDeath(deathChallenge))}>Start Sudden Death</button>
        {!deathChoices.length && <p>Publish a new Sudden Death challenge in ADMIN Arena. Each attempt requires a different challenge.</p>}
      </div>}
    </section>}
    <div className="cc-overview">
      <section className="cc-hero">
        <div className="cc-hero-top"><span><Radio size={15} /> COMPETITION STATUS</span><span className={`cc-phase-tag ${state.phase === 'phase-one' ? 'is-active' : ''}`}><i /> {state.phase === 'phase-one' ? wording('ACTIVE · MOCK', 'ACTIVE') : wording('SIMULATION', 'OFFICIAL')}</span></div>
        <h2>{phaseLabel(state.phase)}</h2>
        {unified && state.phase === 'knockout' && <p>{session ? `Stage ${session.index + 1} · ${TOURNAMENT_STAGES[session.index].name}` : 'No active tournament stage'}</p>}
        <p>{wording('Shared local mock state · no live commands', 'Shared competition state · live commands')}</p>
        <div className="cc-countdown">{clock ? <div><span>COMPETITION COUNTDOWN</span><strong role="timer" aria-label={clock.paused ? 'Competition countdown paused' : 'Competition countdown'}>{formatClock(clock.remainingMs)}</strong></div> : <div><span>COMPETITION COUNTDOWN</span></div>}
          {unified && (state.phase === 'phase-one' || state.phase === 'phase-one-paused' || activeMatch)
            ? <button type="button" className="adm-button" onClick={() => activeMatch
              ? confirm(clock.paused ? 'Resume stage?' : 'Pause stage?', () => clock.paused ? adapter.resumeTournamentStage(true) : adapter.pauseTournamentStage(true))
              : transition(state.phase === 'phase-one-paused' ? 'resume' : 'pause', state.phase === 'phase-one-paused' ? 'Resume Phase One?' : 'Pause Phase One?', wording('This updates the shared mock countdown.', 'This updates the shared countdown.'))}>{clock?.paused || state.phase === 'phase-one-paused' ? 'Resume' : 'Pause'}</button>
            : <Clock3 size={27} />}</div>
        <div className="cc-progress-heading"><span>TIME PROGRESS</span><span>{clock ? `${elapsedPercent}%${clock.paused ? ' · PAUSED' : ''}` : 'INACTIVE'}</span></div>
        <div className="cc-progress" aria-label={clock ? `Elapsed time: ${elapsedPercent}%` : 'Time progress unavailable'}><span style={{ width: `${elapsedPercent}%` }} /></div>
        <p className="cc-time-note">{wording('Mock timing only. ', '')}Competition Control owns the phase transitions.</p>
      </section>
      <section className="cc-command"><div className="cc-section-title"><span><ShieldCheck size={17} /></span><div><h2>Mission controls</h2><p>Available for the current state</p></div></div>
        {unified ? <div className="cc-command-content">
          {state.phase === 'preparation' && primary('Start Phase One', () => transition('startPhaseOne', 'Start Phase One?', wording('Start the shared mock countdown.', 'Start the shared countdown.')))}
          {(state.phase === 'phase-one' || state.phase === 'phase-one-paused') && primary('End Phase One', () => transition('endPhaseOne', 'End Phase One?', 'Close Phase One case access.'))}
          {state.phase === 'phase-one-ended' && <div className="cc-command-actions">
            {!state.confirmedPhaseOneRankings && primary('Confirm Phase One rankings', () => confirm('Confirm Phase One rankings?', () => adapter.confirmPhaseOneRankings()))}
            {legacyRankings && primary('Reconfirm Phase One rankings', () => confirm('Reconfirm legacy Phase One rankings using official tie-break rules and a recorded draw?', () => adapter.confirmPhaseOneRankings({ reconfirmLegacy: true })))}
            {primary('Prepare Tournament', () => transition('beginKnockout', 'Prepare Tournament?', 'Move to the knockout phase.'))}
          </div>}
          {state.phase === 'knockout' && <div className="cc-command-actions">
            {legacyRankings && primary('Reconfirm Phase One rankings', () => confirm('Reconfirm legacy Phase One rankings using official tie-break rules and a recorded draw?', () => adapter.confirmPhaseOneRankings({ reconfirmLegacy: true })))}
            {active ? primary('End Stage', () => confirm('End Stage?', () => adapter.endTournamentStage(true)), !runningMatch)
              : nextStage && <div className="cc-stage-action"><div>{primary(`Start Stage ${nextIndex + 1}`, () => confirm(`Start Stage ${nextIndex + 1}?`, () => adapter.startTournamentStage(challenges, true)), !startable)}
                {!startable && <p className="cc-action-help" role="status">{prerequisites.join(' ')}</p>}</div>
                {!startable && <button className="adm-button" type="button" onClick={() => onNavigate('tournament')}>Open Bracket</button>}</div>}
            {!active && !nextStage && !canFinishCompetition(tournament) && <button className="adm-button" type="button" onClick={() => onNavigate('tournament')}>Open Bracket</button>}
            {!nextStage && primary('Finish Competition', () => transition('endCompetition', 'Finish Competition?', 'Close the competition after confirmed final results.'), !canFinishCompetition(tournament))}
          </div>}
          {state.phase === 'completed' && <p>Competition finished. Final records remain available.</p>}
        </div> : <div className="cc-command-content">
          {state.phase === 'preparation' && <><p>Teams can wait and browse permitted pages before the official start.</p>{primary('Start Phase One', () => transition('startPhaseOne', 'Start Phase One?', 'This starts the shared local mock countdown and enables the first configured wave.'))}</>}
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
        </div><p>Music policy: {state.participantMusicMuted ? 'Muted globally' : 'Allowed, subject to team mute'}. Participant soundtrack: Detective Conan theme (`/audio/conan-theme.mp3`).</p>
      </section> : <section className="cc-panel"><div className="cc-panel-head"><div><p>MISSION SEQUENCE</p><h2>Competition lifecycle</h2></div><span>SIMULATED</span></div><ol className="cc-timeline">{stages.map(([id, name], index) => <li key={id} className={index === currentStage ? 'is-current' : index < currentStage ? 'is-complete' : ''}><span className="cc-step-dot">{index < currentStage ? '✓' : String(index + 1).padStart(2, '0')}</span><div><strong>{name}</strong><small>{index === currentStage ? 'CURRENT PHASE' : index < currentStage ? 'COMPLETED' : 'UPCOMING'}</small></div></li>)}</ol></section>}
    </div>
    {dialog && <ConfirmDialog title={dialog.title} description={dialog.description} confirmLabel={dialog.confirmLabel} note={wording('Local simulation only. No commands are sent to devices.', 'This action applies immediately to the competition.')} onClose={() => setDialog(null)} onConfirm={() => perform(dialog.action)} />}
  </section>;
}
