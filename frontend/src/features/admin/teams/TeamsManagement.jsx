import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, ArrowUp, Download, Ellipsis, Monitor, Plus, ShieldCheck, Users, Wifi, WifiOff } from 'lucide-react';
import { ConfirmDialog, DataTable, FilterSelect, Modal, Pagination, SearchField, StatCard, StatusBadge, Toast } from '../AdminUI';
import { ActionsDialog, CredentialDialog, DistributionDialog, ResetForm, TeamDetails, TeamEmblem, TeamForm } from './TeamDialogs';
import { rosterCsv } from './mockTeamsAdapter';
import { officialTeamData, teamAuditSummary } from './teamManagementData';
import './TeamsManagement.css';
import { wording } from '../../../live/mode.js';

const connectionTone = (status) => status === 'Connected' ? 'success' : status === 'Reconnecting' ? 'warning' : 'neutral';
const options = (values) => values.map(([value, label]) => ({ value, label }));
const CONNECTIONS = options([['all', 'All connections'], ['Connected', 'Connected'], ['Reconnecting', 'Reconnecting'], ['Offline', 'Offline']]);
const ACCOUNTS = options([['all', 'All accounts'], ['Enabled', 'Enabled'], ['Disabled', 'Disabled']]);
const COMPETITIONS = options([['all', 'All competition states'], ['Active', 'Active'], ['Standby', 'Standby'], ['Eliminated', 'Eliminated']]);
const valueFor = (team, field) => field === 'member1' ? team.members[0] : field === 'member2' ? team.members[1] : team[field];
const activityOrder = (value) => {
  if (value === 'Just now') return Number.POSITIVE_INFINITY;
  const match = /^(\d{1,2}):(\d{2})$/.exec(value || '');
  return match ? Number(match[1]) * 60 + Number(match[2]) : -1;
};
const actionText = {
  disable: ['Disable account?', 'Disable account', wording('This changes the simulated account status only. Existing session termination is a separate mock action; no real sign-in is blocked.', 'This team is disconnected now and can no longer log in.')],
  enable: ['Enable account?', 'Enable account', wording('This changes the simulated account status only. Real sign-in remains subject to future backend authorization.', 'This team can log in again.')],
  terminate: [wording('Disconnect simulated session?', 'Disconnect session?'), wording('Disconnect mock session', 'Disconnect session'), wording('A real disconnection would revoke the current session and require the team to reconnect. This preview only marks the simulated session offline.', 'This closes the current session. The team must log in again; its progress is kept.')],
  delete: ['Delete team?', wording('Delete mock team', 'Delete team'), wording('This removes the unused mock team from this browser’s shared registry. Future deletion must be governed by backend retention rules.', 'This permanently removes the unused team and its access.')],
  resetConfirm: ['Reset team password?', wording('Confirm mock reset', 'Reset password'), wording('A real reset would invalidate the previous credential. This preview issues a new one-time fictional password and does not change authentication.', 'The previous password stops working and the team is disconnected.')],
};

function downloadRoster(teams) {
  const blob = new Blob(['\ufeff', rosterCsv(teams)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = wording('c-ode-team-roster-preview.csv', 'c-ode-team-roster.csv');
  document.body.append(anchor); anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function SortLabel({ label, active, direction, onClick }) {
  return <button type="button" className="tr-sort" onClick={onClick}>{label}{active ? direction === 'ascending' ? <ArrowUp size={12} /> : <ArrowDown size={12} /> : <span>↕</span>}</button>;
}

function RowMenu({ team, onAction }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0, visibility: 'hidden' });
  const trigger = useRef(null);
  const menu = useRef(null);
  useLayoutEffect(() => {
    if (!open) return;
    const anchor = trigger.current.getBoundingClientRect();
    const panel = menu.current.getBoundingClientRect();
    const margin = 8; const gap = 4;
    const below = anchor.bottom + gap;
    const above = anchor.top - panel.height - gap;
    const navigation = document.querySelector('.bottom-nav-bar')?.getBoundingClientRect();
    const bottomLimit = navigation && navigation.height > 0 && anchor.right > navigation.left && anchor.left < navigation.right
      ? navigation.top - margin
      : window.innerHeight - margin;
    const top = below + panel.height <= bottomLimit
      ? below
      : above >= margin ? above : Math.max(margin, bottomLimit - panel.height);
    setPosition({
      left: Math.max(margin, Math.min(anchor.right - panel.width, window.innerWidth - panel.width - margin)),
      top,
      visibility: 'visible',
    });
  }, [open]);
  useEffect(() => {
    if (!open) return undefined;
    const outside = (event) => { if (!trigger.current?.contains(event.target) && !menu.current?.contains(event.target)) setOpen(false); };
    const keydown = (event) => { if (event.key === 'Escape') { setOpen(false); trigger.current?.focus(); } };
    const close = () => setOpen(false);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', keydown);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', keydown); window.removeEventListener('scroll', close, true); window.removeEventListener('resize', close); };
  }, [open]);
  const actions = [['details', 'Team details'], ['distribution', 'Credential distribution'], [team.account === 'Enabled' ? 'disable' : 'enable', team.account === 'Enabled' ? 'Disable account' : 'Enable account'], ['delete', 'Delete team']];
  return <><button ref={trigger} type="button" className="tr-more" aria-label={`Actions for ${team.name}`} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((value) => !value)}><Ellipsis size={19} /></button>{open && createPortal(<div ref={menu} className="tr-row-popover" style={position}>{actions.map(([type, label]) => <button type="button" key={type} onClick={() => { setOpen(false); onAction(type, team); }}>{label}</button>)}</div>, document.body)}</>;
}

export default function TeamsManagement({ adapter, competitionAdapter, tournamentAdapter }) {
  const [teams, setTeams] = useState(() => adapter.list());
  const [, setRevision] = useState(0);
  useEffect(() => {
    const update = () => setRevision((value) => value + 1);
    const unsubscribeTeams = adapter.subscribe(() => setTeams(adapter.list()));
    const unsubscribeCompetition = competitionAdapter.subscribe(update);
    const unsubscribeTournament = tournamentAdapter?.subscribe(update);
    return () => { unsubscribeTeams(); unsubscribeCompetition(); unsubscribeTournament?.(); };
  }, [adapter, competitionAdapter, tournamentAdapter]);
  const [query, setQuery] = useState('');
  const [connection, setConnection] = useState('all');
  const [account, setAccount] = useState('all');
  const [competition, setCompetition] = useState('all');
  const [sort, setSort] = useState({ key: 'id', direction: 'ascending' });
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState(null);
  const close = useCallback(() => setDialog(null), []);
  const refresh = () => { const current = adapter.list(); competitionAdapter.syncTeams(current); setTeams(current); };
  const notify = (message, error = false) => setNotice({ message, tone: error ? 'error' : 'success' });
  const auditTeam = async (action, teamId, previous, updated) => {
    try { await competitionAdapter.recordTeamAudit(action, teamId, previous, updated); return true; }
    catch (error) { notify(`Team saved, but its audit entry failed: ${error.message}`, true); return false; }
  };
  const run = async (operation) => {
    try { await operation(); }
    catch (error) { notify(error.message || wording('The mock operation could not be completed.', 'The operation could not be completed.'), true); }
    finally { refresh(); }
  };
  const setFilter = (setter) => (value) => { setter(value); setPage(1); };
  const changeSort = (field) => { setSort((current) => ({ key: field, direction: current.key === field && current.direction === 'ascending' ? 'descending' : 'ascending' })); setPage(1); };

  const competitionData = competitionAdapter.snapshot();
  const tournament = tournamentAdapter?.snapshot?.() ?? competitionData.tournament;
  const now = Date.now();
  const displayTeams = teams.map((team) => officialTeamData({ team, roster: teams, competition: competitionData, tournament, now }));
  const count = (predicate) => displayTeams.filter(predicate).length;
  const stats = [
    { label: 'TOTAL TEAMS', value: displayTeams.length, detail: wording('Mock accounts', 'Team accounts'), icon: Users },
    { label: 'ONLINE', value: count((team) => team.connection === 'Connected'), detail: wording('Simulated connections', 'Connected now'), icon: Wifi },
    { label: 'OFFLINE', value: count((team) => team.connection !== 'Connected'), detail: 'Including reconnecting', icon: WifiOff },
  ];
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return displayTeams.filter((team) => (!term || [team.id, team.name, ...team.members, team.workstation].some((value) => value.toLocaleLowerCase().includes(term))) && (connection === 'all' || team.connection === connection) && (account === 'all' || team.account === account) && (competition === 'all' || team.competition === competition))
      .sort((a, b) => {
        const left = String(valueFor(a, sort.key) ?? '');
        const right = String(valueFor(b, sort.key) ?? '');
        const compare = sort.key === 'lastActivity'
          ? Math.sign(activityOrder(left) - activityOrder(right)) || 0
          : left.localeCompare(right, undefined, { numeric: true, sensitivity: 'base' });
        return sort.direction === 'ascending' ? compare : -compare;
      });
  }, [displayTeams, query, connection, account, competition, sort]);
  const pageSize = 6; const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize)); const activePage = Math.min(page, pageCount);
  const rows = filtered.slice((activePage - 1) * pageSize, activePage * pageSize);
  const column = (key, label, render) => ({ key, label: <SortLabel label={label} active={sort.key === key} direction={sort.direction} onClick={() => changeSort(key)} />, sortDirection: sort.key === key ? sort.direction : undefined, render });
  const columns = [
    column('name', 'TEAM', (team) => <div className="tr-team"><TeamEmblem team={team} /><div><strong>{team.name}</strong><small>{team.id} {team.account === 'Disabled' ? '· Account disabled' : ''}</small></div></div>),
    column('member1', 'MEMBERS', (team) => <div className="tr-members"><span>{team.members[0]}</span><span>{team.members[1]}</span></div>),
    column('workstation', 'COMPUTER', (team) => <span className="tr-workstation"><Monitor size={14} /> {team.workstation}</span>),
    column('connection', 'STATUS', (team) => <StatusBadge tone={connectionTone(team.connection)}>{team.connection === 'Connected' ? 'Online' : team.connection === 'Reconnecting' ? 'Offline · reconnecting' : 'Offline'}</StatusBadge>),
    { key: 'points', label: 'POINTS', render: (team) => <strong className="tr-points">{team.points.toLocaleString('en-US')}</strong> },
    { key: 'actions', label: 'ACTIONS', render: (team) => <div className="tr-row-actions"><button type="button" className="adm-button" onClick={() => setDialog({ type: 'edit', team })}>Edit</button><RowMenu team={team} onAction={(type, selected) => setDialog({ type, team: selected })} /></div> },
  ];

  const onAction = (type, team) => setDialog({ type, team });
  const liveTeam = dialog?.team ? displayTeams.find((team) => team.id === dialog.team.id) : null;
  const activeDialog = dialog?.team && liveTeam ? { ...dialog, team: liveTeam } : dialog;
  const confirm = async () => {
    const { type, team, password } = activeDialog;
    await run(async () => {
      if (type === 'disable' || type === 'enable') {
        const updated = await adapter.setEnabled(team.id, type === 'enable');
        setDialog(null);
        if (await auditTeam(type === 'enable' ? 'Enable team account' : 'Disable team account', team.id, team.account, updated.account)) notify(`Account ${type === 'enable' ? 'enabled' : 'disabled'} ${wording('in simulated preview', 'now')}.`);
      } else if (type === 'terminate') {
        const updated = await adapter.terminate(team.id);
        setDialog(null);
        if (await auditTeam('Disconnect team session', team.id, team.connection, updated.connection)) notify(wording('Mock session marked offline. No real session was disconnected.', 'The team was disconnected.'));
      } else if (type === 'delete') {
        if (team.hasOfficialRecords) throw new Error('Teams with official competition records cannot be deleted.');
        await adapter.remove(team.id, { hasOfficialRecords: team.hasOfficialRecords });
        setDialog(null);
        if (await auditTeam('Delete team', team.id, teamAuditSummary(team), null)) notify(wording('Team removed from the shared mock registry.', 'Team deleted.'));
      } else if (type === 'resetConfirm') {
        const updated = await adapter.resetCredential(team.id, password);
        setDialog({ type: 'credential', team: updated, password });
        await auditTeam('Reset team password', team.id, null, wording('New one-time fictional credential issued.', 'New one-time credential issued.'));
      }
    });
  };
  const markDistributed = async () => {
    const team = activeDialog.team;
    await run(async () => {
      const updated = await adapter.markDistributed(team.id);
      setDialog((current) => ({ ...current, team: updated }));
      if (await auditTeam('Confirm credential distribution', team.id, Boolean(team.distributed), Boolean(updated.distributed))) notify(wording('Credential distribution confirmed in preview.', 'Credential distribution confirmed.'));
    });
  };
  const saveEdit = async (fields) => {
    const before = activeDialog.team;
    const updated = await adapter.update(before.id, fields);
    refresh();
    close();
    const identityChanged = before.name !== updated.name || before.workstation !== updated.workstation || before.members.some((member, index) => member !== updated.members[index]);
    const musicChanged = Boolean(before.musicMuted) !== Boolean(updated.musicMuted);
    let audited = true;
    if (musicChanged) audited = (await auditTeam('Update participant music', before.id, Boolean(before.musicMuted), Boolean(updated.musicMuted))) && audited;
    if (identityChanged) audited = (await auditTeam('Edit team identity', before.id, teamAuditSummary(before), teamAuditSummary(updated))) && audited;
    if (audited) notify(identityChanged || musicChanged ? wording('Team details saved in the shared mock registry.', 'Team details saved.') : wording('No team settings changed in the mock registry.', 'No team settings changed.'));
  };
  const createTeam = async (fields) => {
    const created = await adapter.create(fields);
    refresh();
    setDialog({ type: 'credential', team: created, password: fields.password });
    if (await auditTeam('Create team', created.id, null, teamAuditSummary(created))) notify(wording('Fictional team created. Issue its one-time credential.', 'Team created. Issue its one-time credential.'));
  };

  return <div className="tr-page">
    <div className="adm-page-head tr-page-head"><div><p>MANAGEMENT <span>/</span> TEAM REGISTRY</p><h1>Teams Management</h1><span>Manage teams, computers and{wording(' simulated', '')} sessions.</span></div><div className="tr-head-actions"><button type="button" className="adm-button adm-button--primary" onClick={() => setDialog({ type: 'create' })}><Plus size={16} /> New Team</button></div></div>
    <div className="tr-metrics">{stats.map((stat) => <StatCard key={stat.label} {...stat} />)}</div>
    <section className="adm-panel tr-registry">
      <header className="adm-panel__head"><div className="adm-panel__title"><span><Users size={17} /></span><div><h2>Team registry</h2><small>ADMINISTRATOR-MANAGED ACCOUNTS</small></div></div><span className="adm-panel__tag">{wording('FICTIONAL DATA', 'OFFICIAL DATA')}</span></header>
      <div className="tr-toolbar"><SearchField label="Search team registry" value={query} onChange={setFilter(setQuery)} placeholder="Search team, member or computer..." /><details className="tr-filter-more"><summary>Filters &amp; export</summary><div><FilterSelect label="Connection status" value={connection} onChange={setFilter(setConnection)} options={CONNECTIONS} /><FilterSelect label="Account status" value={account} onChange={setFilter(setAccount)} options={ACCOUNTS} /><FilterSelect label="Competition status" value={competition} onChange={setFilter(setCompetition)} options={COMPETITIONS} /><button type="button" className="adm-button" onClick={() => { try { downloadRoster(displayTeams); notify(wording('Fictional roster exported without passwords.', 'Roster exported without passwords.')); } catch { notify('The roster could not be exported in this browser.', true); } }}><Download size={14} /> Export roster</button></div></details></div>
      <DataTable columns={columns} rows={rows} emptyMessage="Try a different search or filter." />
      <Pagination page={activePage} pageCount={pageCount} onChange={setPage} from={(activePage - 1) * pageSize + 1} to={Math.min(activePage * pageSize, filtered.length)} total={filtered.length} />
    </section>
    <p className="tr-footnote"><ShieldCheck size={14} /> {wording('MOCK REGISTRY · SIMULATED SESSIONS AND ACCOUNTS', 'OFFICIAL REGISTRY')} · OFFICIAL POINTS ARE READ ONLY</p>
    {dialog?.type === 'create' && <TeamForm key="create" nextId={adapter.nextId()} teams={displayTeams} onClose={close} onSave={createTeam} />}
    {dialog?.type === 'edit' && activeDialog?.team && <TeamForm key={`edit-${activeDialog.team.id}`} team={activeDialog.team} teams={displayTeams} onClose={close} onAction={onAction} onSave={saveEdit} />}
    {dialog?.type === 'details' && activeDialog?.team && <TeamDetails team={activeDialog.team} onClose={close} onAction={onAction} />}
    {dialog?.type === 'actions' && activeDialog?.team && <ActionsDialog team={activeDialog.team} onClose={close} onAction={onAction} />}
    {dialog?.type === 'reset' && activeDialog?.team && <ResetForm team={activeDialog.team} onClose={close} onNext={(password) => setDialog({ ...dialog, type: 'resetConfirm', password })} />}
    {dialog?.type === 'credential' && activeDialog?.team && <CredentialDialog team={activeDialog.team} password={dialog.password} onClose={close} onDistributed={markDistributed} notify={notify} />}
    {dialog?.type === 'distribution' && activeDialog?.team && <DistributionDialog team={activeDialog.team} onClose={close} onDistributed={markDistributed} onReset={() => setDialog({ type: 'reset', team: activeDialog.team })} />}
    {dialog?.type === 'delete' && activeDialog?.team?.hasOfficialRecords && <Modal title="Deletion unavailable" onClose={close}><div className="adm-modal__body"><p>This team has official competition records. Deletion is blocked{wording(' in this preview; a future backend must enforce the applicable retention policy', '')}.</p></div><footer><button className="adm-button" type="button" onClick={close}>Close</button></footer></Modal>}
    {activeDialog && actionText[activeDialog.type] && !(activeDialog.type === 'delete' && activeDialog.team?.hasOfficialRecords) && <ConfirmDialog title={actionText[activeDialog.type][0]} confirmLabel={actionText[activeDialog.type][1]} description={`${activeDialog.team.name}: ${actionText[activeDialog.type][2]}`} note={wording('Browser-local mock action only. No backend, real account, credential or device session is changed.', 'This action applies immediately to the competition.')} onClose={close} onConfirm={confirm} />}
    <Toast message={notice?.message} tone={notice?.tone} onDismiss={() => setNotice(null)} />
  </div>;
}
