import { Activity, ArrowRight, CheckCircle2, CircleDot, Clock3, FileCode2, Flag, MonitorPlay, Pause, Play, Radio, Send, ShieldCheck, Swords, UnlockKeyhole, Users, Wifi } from 'lucide-react';
import { DataTable, EmptyState, FilterSelect, Pagination, SearchField, StatCard, StatusBadge } from './AdminUI';

const number = (value) => value == null ? '—' : Number(value).toLocaleString('en-US');
const connectionTone = (value) => value === 'Connected' ? 'success' : value === 'Reconnecting' ? 'warning' : 'danger';
const ACTIVITY_ICONS = { submission: CheckCircle2, connection: Wifi, wave: UnlockKeyhole, projector: MonitorPlay, admin: ShieldCheck, competition: Activity };

function PanelHead({ icon: Icon, title, kicker, aside }) {
  return <header className="adm-panel__head"><div className="adm-panel__title"><span><Icon size={17} /></span><div><h2>{title}</h2>{kicker && <small>{kicker}</small>}</div></div>{aside}</header>;
}

function TeamMonitor({ teams, search, setSearch, filter, setFilter, page, setPage }) {
  const filtered = teams.filter((team) => team.name.toLowerCase().includes(search.trim().toLowerCase()) && (filter === 'all' || team.connection.toLowerCase() === filter));
  const size = 5; const pageCount = Math.max(1, Math.ceil(filtered.length / size)); const current = Math.min(page, pageCount);
  const rows = filtered.slice((current - 1) * size, current * size);
  const columns = [
    { key: 'name', label: 'TEAM', render: (row) => <div className="adm-team"><span>{row.code}</span><strong>{row.name}</strong></div> },
    { key: 'connection', label: 'CONNECTION', render: (row) => <StatusBadge tone={connectionTone(row.connection)}>{row.connection}</StatusBadge> },
    { key: 'rank', label: 'RANK', render: (row) => row.rank == null ? '—' : `#${String(row.rank).padStart(2, '0')}` },
    { key: 'points', label: 'POINTS', render: (row) => number(row.points) },
    { key: 'solved', label: 'SOLVED' },
    { key: 'status', label: 'STATUS', render: (row) => <StatusBadge tone={row.status === 'Active' ? 'success' : row.status === 'Paused' ? 'warning' : 'neutral'}>{row.status}</StatusBadge> },
  ];
  return <section className="adm-panel adm-teams"><PanelHead icon={Users} title="Team monitoring" kicker="TEAM STATUS OVERVIEW" aside={<span className="adm-panel__tag">MOCK DATA</span>} />
    <div className="adm-table-tools"><SearchField label="Search teams" value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search teams..." /><FilterSelect label="Filter by connection" value={filter} onChange={(value) => { setFilter(value); setPage(1); }} options={[{ value: 'all', label: 'All connections' }, { value: 'connected', label: 'Connected' }, { value: 'reconnecting', label: 'Reconnecting' }, { value: 'disconnected', label: 'Disconnected' }]} /></div>
    <DataTable columns={columns} rows={rows} emptyMessage="Try another team name or connection filter." />
    <Pagination page={current} pageCount={pageCount} onChange={setPage} from={(current - 1) * size + 1} to={Math.min(current * size, filtered.length)} total={filtered.length} />
  </section>;
}

function ProjectorMonitor({ projector, onNavigate }) {
  return <section className="adm-panel adm-projector"><PanelHead icon={MonitorPlay} title="Projector monitoring" kicker="PRESENTATION SYSTEM" aside={<StatusBadge tone={connectionTone(projector.connection)}>{projector.connection}</StatusBadge>} />
    <div className="adm-projector__body"><div className="adm-projector__screen"><div><span>SIMULATED OUTPUT</span><MonitorPlay size={24} /><strong>{projector.display}</strong><small>{projector.detail}</small></div></div><div className="adm-projector__rows"><div><span>Current scene</span><strong>{projector.scene}</strong></div><div><span>Audio status</span><strong><i /> {projector.audio}</strong></div></div><button type="button" className="adm-text-button" onClick={() => onNavigate('projector')}>Projector Control <ArrowRight size={14} /></button></div>
  </section>;
}

function ActivityFeed({ activity }) {
  return <section className="adm-panel adm-activity"><PanelHead icon={Activity} title="Recent activity" kicker="OPERATION LOG" aside={<span className="adm-panel__tag">SAMPLE EVENTS</span>} /><div className="adm-activity__list">{activity.length ? activity.map((item) => { const Icon = ACTIVITY_ICONS[item.type] || CircleDot; return <div className="adm-event" key={item.id}><span><Icon size={14} /></span><div><strong>{item.title}</strong><small>{item.detail}</small></div><time>{item.time}</time></div>; }) : <EmptyState title="No recent activity" description="Events will appear when available." />}</div><div className="adm-activity__foot">Fictional snapshot · not a live activity log</div></section>;
}

export default function AdminDashboard({ data, competition, onAction, onNavigate, search, setSearch, filter, setFilter, page, setPage }) {
  const m = { ...data.metrics, ...competition.metrics };
  const teams = data.teams.map((team) => competition.actions === 'standby'
    ? { ...team, rank: null, points: 0, solved: 0, status: 'Standby' }
    : competition.actions === 'paused' ? { ...team, status: 'Paused' }
      : competition.actions === 'transition' ? { ...team, status: 'Waiting' }
      : competition.actions === 'completed' ? { ...team, status: 'Completed' } : team);
  const canPause = ['running', 'knockout', 'paused'].includes(competition.actions);
  const stats = [
    { label: 'REGISTERED TEAMS', value: number(m.registered), detail: 'Teams registered', icon: Users },
    { label: 'CONNECTED TEAMS', value: number(m.connected), detail: 'Connected terminals', icon: Wifi },
    { label: 'ACTIVE TEAMS', value: number(m.active), detail: 'In competition', icon: Activity },
    { label: 'TOTAL CHALLENGES', value: number(m.challenges), detail: 'In challenge bank', icon: FileCode2 },
    { label: 'UNLOCKED CASES', value: number(m.unlocked), detail: 'Currently available', icon: UnlockKeyhole },
    { label: 'TOTAL SUBMISSIONS', value: number(m.submissions), detail: 'Official submissions', icon: Send },
    { label: 'ACCEPTED', value: number(m.accepted), detail: 'Accepted submissions', icon: CheckCircle2 },
    { label: 'TIME REMAINING', value: competition.timer || '—', detail: competition.timer ? 'Static mock snapshot' : 'Not configured in snapshot', icon: Clock3, tone: 'gold' },
  ];
  return <>
    <div className="adm-page-head"><div><p>COMMAND <span>/</span> OVERVIEW</p><h1>Dashboard</h1><span>Operational overview of the competition environment.</span></div><span className="adm-demo-tag"><i /> DEMONSTRATION DATA</span></div>
    <div className="adm-metrics">{stats.map((stat) => <StatCard key={stat.label} {...stat} />)}</div>
    <div className="adm-control-grid">
      <section className="adm-panel adm-competition"><PanelHead icon={Activity} title="Competition status" kicker="CURRENT OPERATION" aside={<StatusBadge tone={competition.tone}>{competition.label}</StatusBadge>} /><div className="adm-competition__body">
        <div className="adm-competition__details"><div><small>CURRENT PHASE</small><strong>{competition.phase}</strong></div><div><small>CURRENT ROUND</small><strong>{competition.round}</strong></div><div><small>CHALLENGE WAVE</small><strong>{competition.wave}</strong></div><div><small>OFFICIAL TIMER <em>MOCK SNAPSHOT</em></small><strong className="adm-timer">{competition.timer || '—'}</strong></div></div>
        <div className="adm-progress"><div><span>COMPETITION PROGRESS</span><strong>{competition.progress}%</strong></div><div role="progressbar" aria-label="Mock competition progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={competition.progress}><i style={{ width: `${competition.progress}%` }} /></div><small>{competition.note}</small></div>
      </div></section>
      <section className="adm-panel adm-quick"><PanelHead icon={Flag} title="Quick actions" kicker="COMMAND SHORTCUTS" aside={<span className="adm-panel__tag">MOCK ONLY</span>} /><div className="adm-quick__body">
        <button type="button" className="adm-quick__primary" disabled={competition.actions !== 'standby'} onClick={() => onAction('start')}><Play size={16} /> Start competition <ArrowRight size={15} /></button>
        <button type="button" disabled={!canPause} onClick={() => onAction(competition.actions === 'paused' ? 'resume' : 'pause')}>{competition.actions === 'paused' ? <Play size={16} /> : <Pause size={16} />} {competition.actions === 'paused' ? 'Resume competition' : 'Pause competition'}</button>
        <button type="button" disabled={competition.actions !== 'running'} onClick={() => onAction('wave')}><UnlockKeyhole size={16} /> Unlock next wave</button>
        <button type="button" onClick={() => onNavigate('tournament')}><Swords size={16} /> Tournament control</button>
        <button type="button" onClick={() => onNavigate('projector')}><MonitorPlay size={16} /> Projector control</button>
      </div></section>
    </div>
    <div className="adm-lower-grid"><TeamMonitor teams={teams} search={search} setSearch={setSearch} filter={filter} setFilter={setFilter} page={page} setPage={setPage} /><ProjectorMonitor projector={data.projector} onNavigate={onNavigate} /><ActivityFeed activity={competition.actions === 'standby' ? [] : data.activity} /></div>
    <footer className="adm-page-footer"><span>C-ODE // ADMIN CONTROL CENTER</span><span>PREVIEW ONLY · NO BACKEND CONNECTION</span></footer>
  </>;
}
