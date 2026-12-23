import { Activity, BookOpen, CheckCircle2, ChevronRight, CircleDot, Clock3, FlaskConical, LockKeyhole, Pause, Radio, Shield, ShieldCheck, Swords, Trophy, Users, WifiOff } from 'lucide-react';
import logo from '../../assets/logos/c-ode-full-logo.svg';
import { CONNECTION_STATES, DEFAULT_PERMISSIONS, WAITING_STATES } from './waitingRoomModel';
import './WaitingRoom.css';

const STATE_ICONS = {
  PRE_COMPETITION: Shield,
  PHASE_TRANSITION: Activity,
  MATCH_WAITING: Swords,
  COMPETITION_PAUSED: Pause,
  AWAITING_OPPONENT: CircleDot,
  ELIMINATED: LockKeyhole,
  COMPETITION_FINISHED: Trophy,
};

const TIME_LABELS = {
  PRE_COMPETITION: 'OFFICIAL COMPETITION START',
  PHASE_TRANSITION: 'OFFICIAL NEXT PHASE START',
  MATCH_WAITING: 'OFFICIAL MATCH START',
  AWAITING_OPPONENT: 'OFFICIAL NEXT ROUND START',
};

function TeamMark({ team }) {
  return team?.emblem
    ? <img className="wr-team__emblem" src={team.emblem} alt="" />
    : <span className="wr-team__fallback" aria-hidden="true"><Users size={21} /></span>;
}

function Radar({ icon: Icon }) {
  return <div className="wr-radar" aria-hidden="true">
    <div className="wr-radar__ticks" />
    <div className="wr-radar__grid" />
    <div className="wr-radar__ring wr-radar__ring--one" />
    <div className="wr-radar__ring wr-radar__ring--two" />
    <div className="wr-radar__beam" />
    <i className="wr-radar__point wr-radar__point--one" /><i className="wr-radar__point wr-radar__point--two" /><i className="wr-radar__point wr-radar__point--three" />
    <div className="wr-radar__core"><Icon size={38} strokeWidth={1.35} /></div>
    <span className="wr-radar__coord wr-radar__coord--top">N</span><span className="wr-radar__coord wr-radar__coord--bottom">S</span>
  </div>;
}

function NavigationAction({ icon: Icon, label, onAction }) {
  return <button className="wr-action" type="button" onClick={onAction} disabled={!onAction}>
    <span className="wr-action__icon"><Icon size={16} /></span><span>{label}</span><ChevronRight size={15} />
  </button>;
}

/**
 * Stateless read-only view. data: {state, connection, team, connectedTeams,
 * totalTeams, context: {operationStatus, detail, items, opponent, showOpponent,
 * officialStartTime}, announcement, permissions}. Pass updated snapshots to
 * react to future synchronization; callbacks are optional and never navigate
 * by default. Backend authorization must enforce every permission.
 */
export default function WaitingRoom({ data, actions = {} }) {
  const state = WAITING_STATES[data.state] ? data.state : 'PRE_COMPETITION';
  const config = WAITING_STATES[state];
  const Icon = STATE_ICONS[state];
  const connection = CONNECTION_STATES[data.connection] ? data.connection : 'disconnected';
  const permissions = { ...DEFAULT_PERMISSIONS, ...data.permissions };
  const context = data.context || {};
  const connected = connection === 'connected';
  const completed = state === 'ELIMINATED' || state === 'COMPETITION_FINISHED';
  const timeLabel = TIME_LABELS[state];
  const startTime = timeLabel && context.officialStartTime && !Number.isNaN(Date.parse(context.officialStartTime))
    ? new Date(context.officialStartTime).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
    : null;
  const progressLabel = completed ? 'RECORD AVAILABLE // READ ONLY' : state === 'COMPETITION_PAUSED' ? 'PAUSED // AWAITING RESUME' : 'AWAITING AUTHORIZATION';
  const footerNote = completed ? 'COMPETITION RECORD // READ ONLY' : state === 'COMPETITION_PAUSED' ? 'RESUMPTION // AWAITING COMMAND' : `${timeLabel} // ${startTime || 'NOT ANNOUNCED'}`;
  const connectionLabel = connected ? 'SECURE CHANNEL // ACTIVE DISPLAY' : connection === 'connecting' ? 'DISPLAY // CONNECTING TO CONTROL' : connection === 'reconnecting' ? 'DISPLAY // RECONNECTING TO CONTROL' : 'DISPLAY // CONNECTION INTERRUPTED';

  return <main className={`wr${state === 'ELIMINATED' ? ' wr--terminated' : ''}${data.mock ? ' wr--shared' : ''}`} data-state={state}>
    <div className="wr__wrap">
      <header className="wr-header">
        <div className="wr-header__brand"><img src={logo} alt="C-ODE" /><span className="wr-header__divider" /><div><strong>OPERATION CONTROL</strong><small>{data.mock ? 'DEVELOPMENT MOCK // TEAM TERMINAL' : 'CLASSIFIED // TEAM TERMINAL'}</small></div></div>
        <div className={`wr-connection wr-connection--${connection}`} role="status">
          {connection === 'disconnected' ? <WifiOff size={14} /> : <span className="wr-connection__dot" />}
          <span>{CONNECTION_STATES[connection]}</span>
        </div>
      </header>

      <div className="wr-main">
        <section className="wr-standby" aria-labelledby="wr-heading">
          <div className="wr-standby__top"><span><i /> {connectionLabel}</span><span>SYS. 01</span></div>
          <div className="wr-standby__content">
            <div className="wr-visual"><span className="wr-visual__label">SURVEILLANCE ACTIVE <b> / / </b> {completed ? 'CLOSED' : state === 'COMPETITION_PAUSED' ? 'PAUSED' : 'STANDBY'}</span><Radar icon={Icon} /><span className="wr-visual__foot">SIGNAL MONITOR <b>•</b> OPERATION CONTROL</span></div>
            <div className="wr-copy">
              <div className="wr-copy__eyebrow"><span /> CLASSIFIED // {config.label}</div>
              <h1 id="wr-heading">{context.heading || config.heading}</h1>
              <p>{context.message || config.message}</p>
              <div className="wr-waiting"><span className="wr-waiting__dots"><i /><i /><i /></span><span>{context.progressLabel || progressLabel}</span></div>
              <div className="wr-copy__line"><ShieldCheck size={15} /> {context.detail || 'Your current operation remains available.'}</div>
            </div>
          </div>
          <div className="wr-standby__bottom"><span>{completed ? 'RECORD // READ ONLY' : state === 'COMPETITION_PAUSED' ? 'OPERATION ON HOLD' : 'AUTHORIZATION REQUIRED'}</span><span>PROTOCOL // C-ODE</span></div>
        </section>

        <aside className="wr-side" aria-label="Operation information">
          <section className="wr-card wr-team">
            <div className="wr-card__heading"><span><Users size={15} /> ASSIGNED TEAM</span><span className="wr-tag">VERIFIED</span></div>
            <div className="wr-team__body"><TeamMark team={data.team} /><div><small>TEAM IDENTITY</small><strong>{data.team?.name || 'Team unavailable'}</strong><span>{data.team?.terminal ? `ASSIGNED TERMINAL // ${data.team.terminal}` : 'ASSIGNED TERMINAL // PENDING'}</span></div></div>
          </section>
          <section className="wr-card wr-intel">
            <div className="wr-card__heading"><span><Activity size={15} /> OPERATION INTELLIGENCE</span><span className="wr-card__code">{connected ? 'CURRENT CONTEXT' : 'LAST KNOWN'}</span></div>
            <div className="wr-intel__row"><span>{connected ? 'CONNECTED TEAMS' : 'TEAMS // LAST KNOWN'}</span><strong>{data.connectedTeams ?? '—'}{data.totalTeams != null && <small> / {data.totalTeams}</small>}</strong></div>
            {(context.items || []).map((item) => <div className="wr-intel__row" key={item.label}><span>{item.label}</span><strong>{item.value || 'Pending'}</strong></div>)}
            {context.showOpponent && <div className="wr-intel__row"><span>OPPONENT</span><strong className="wr-opponent">{context.opponent?.emblem && <img src={context.opponent.emblem} alt="" />}{context.opponent?.name || 'Awaiting assignment'}</strong></div>}
            {startTime && <div className="wr-intel__row"><span>{timeLabel}</span><strong>{startTime}</strong></div>}
          </section>
          <section className="wr-card wr-transmission">
            <div className="wr-card__heading"><span><Radio size={15} /> COMMAND TRANSMISSION</span><span className="wr-card__code">ADMIN MESSAGE</span></div>
            <div className="wr-transmission__body"><span className="wr-transmission__quote">“</span><p>{data.announcement || 'No new transmissions from operation control.'}</p></div>
            <div className="wr-transmission__foot"><span><i /> {connected ? 'SECURE CHANNEL' : 'LAST KNOWN MESSAGE'}</span><span>END TRANSMISSION</span></div>
          </section>
        </aside>
      </div>

      <footer className="wr-footer">
        <div className="wr-footer__label"><span>AVAILABLE RESOURCES</span><small>ACCESS // AS PERMITTED</small></div>
        <nav className="wr-actions" aria-label="Available resources">
          {permissions.viewCompetitionRules && <NavigationAction icon={BookOpen} label="Competition Rules" onAction={actions.rules} />}
          {permissions.viewTeamInformation && <NavigationAction icon={Users} label="My Team" onAction={actions.team} />}
          {permissions.accessPractice && <NavigationAction icon={FlaskConical} label="Practice" onAction={actions.practice} />}
          {permissions.viewRankings && <NavigationAction icon={Trophy} label="Rankings" onAction={actions.rankings} />}
        </nav>
        <div className="wr-footer__note"><Clock3 size={14} /> {footerNote} <CheckCircle2 size={13} /></div>
      </footer>
    </div>
  </main>;
}
