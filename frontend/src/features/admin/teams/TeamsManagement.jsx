import { useCallback, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Download, Ellipsis, Monitor, Plus, ShieldCheck, ShieldOff, Users, Wifi, WifiOff } from 'lucide-react';
import { ConfirmDialog, DataTable, FilterSelect, Modal, Pagination, SearchField, StatCard, StatusBadge, Toast } from '../AdminUI';
import { ActionsDialog, CredentialDialog, DistributionDialog, ReassignForm, ResetForm, TeamDetails, TeamEmblem, TeamForm } from './TeamDialogs';
import { rosterCsv } from './mockTeamsAdapter';
import './TeamsManagement.css';

const connectionTone = (status) => status === 'Connected' ? 'success' : status === 'Reconnecting' ? 'warning' : 'neutral';
const competitionTone = (status) => status === 'Active' ? 'success' : status === 'Eliminated' ? 'danger' : 'neutral';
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
  disable: ['Disable account?', 'Disable account', 'This prevents future sign-in when enforced by a backend. Existing session termination must be handled separately. This preview only changes the mock account status.'],
  enable: ['Enable account?', 'Enable account', 'This allows sign-in only after future backend authorization. This preview changes the mock account status only.'],
  terminate: ['Terminate active session?', 'Terminate mock session', 'A real termination would revoke the current session and require the team to reconnect. This preview only marks the simulated session offline.'],
  delete: ['Delete team?', 'Delete mock team', 'This removes the team from the in-memory preview. Future deletion must be prevented or governed by backend rules when official records exist.'],
  resetConfirm: ['Reset team password?', 'Confirm mock reset', 'A real reset would invalidate the previous credential. This preview issues a new fictional password and does not change authentication.'],
  reassignConfirm: ['Reassign workstation?', 'Confirm mock reassignment', 'A real reassignment requires backend authorization and may affect the active session. This preview changes only the mock assignment.'],
};

function downloadRoster(teams) {
  const blob = new Blob(['\ufeff', rosterCsv(teams)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = 'c-ode-team-roster-preview.csv';
  document.body.append(anchor); anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function SortLabel({ label, active, direction, onClick }) {
  return <button type="button" className="tr-sort" onClick={onClick}>{label}{active ? direction === 'ascending' ? <ArrowUp size={12} /> : <ArrowDown size={12} /> : <span>↕</span>}</button>;
}

export default function TeamsManagement({ adapter }) {
  const [teams, setTeams] = useState(() => adapter.list());
  const [query, setQuery] = useState('');
  const [connection, setConnection] = useState('all');
  const [account, setAccount] = useState('all');
  const [competition, setCompetition] = useState('all');
  const [sort, setSort] = useState({ key: 'id', direction: 'ascending' });
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState(null);
  const close = useCallback(() => setDialog(null), []);
  const refresh = () => setTeams(adapter.list());
  const notify = (message, error = false) => setNotice({ message, tone: error ? 'error' : 'success' });
  const run = (operation) => { try { operation(); refresh(); } catch (error) { notify(error.message || 'The mock operation could not be completed.', true); } };
  const filterChange = (setter) => (value) => { setter(value); setPage(1); };
  const count = (predicate) => teams.filter(predicate).length;
  const stats = [
    { label: 'REGISTERED TEAMS', value: teams.length, detail: 'Team accounts', icon: Users },
    { label: 'CONNECTED TEAMS', value: count((team) => team.connection === 'Connected'), detail: 'Connected terminals', icon: Wifi },
    { label: 'OFFLINE TEAMS', value: count((team) => team.connection === 'Offline'), detail: 'Not connected', icon: WifiOff },
    { label: 'ACTIVE ACCOUNTS', value: count((team) => team.account === 'Enabled'), detail: 'Enabled for sign-in', icon: ShieldCheck },
    { label: 'DISABLED ACCOUNTS', value: count((team) => team.account === 'Disabled'), detail: 'Account disabled', icon: ShieldOff },
  ];
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return teams.filter((team) => (!term || [team.id, team.name, ...team.members, team.workstation].some((value) => value.toLocaleLowerCase().includes(term))) && (connection === 'all' || team.connection === connection) && (account === 'all' || team.account === account) && (competition === 'all' || team.competition === competition))
      .sort((a, b) => {
        const left = String(valueFor(a, sort.key) ?? '');
        const right = String(valueFor(b, sort.key) ?? '');
        const compare = sort.key === 'lastActivity'
          ? Math.sign(activityOrder(left) - activityOrder(right)) || 0
          : left.localeCompare(right, undefined, { numeric: true, sensitivity: 'base' });
        return sort.direction === 'ascending' ? compare : -compare;
      });
  }, [teams, query, connection, account, competition, sort]);
  const pageSize = 6; const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize)); const activePage = Math.min(page, pageCount);
  const rows = filtered.slice((activePage - 1) * pageSize, activePage * pageSize);
  const setFilter = (setter) => (value) => { setter(value); setPage(1); };
  const changeSort = (field) => { setSort((current) => ({ key: field, direction: current.key === field && current.direction === 'ascending' ? 'descending' : 'ascending' })); setPage(1); };
  const column = (key, label, render) => ({ key, label: <SortLabel label={label} active={sort.key === key} direction={sort.direction} onClick={() => changeSort(key)} />, sortDirection: sort.key === key ? sort.direction : undefined, render });
  const columns = [
    column('id', 'TEAM ID'), column('name', 'TEAM', (team) => <div className="tr-team"><TeamEmblem team={team} /><div><strong>{team.name}</strong><small>{team.distributed ? 'Credentials distributed' : 'Distribution pending'}</small></div></div>),
    column('member1', 'OPERATIVE 01', (team) => team.members[0]), column('member2', 'OPERATIVE 02', (team) => team.members[1]),
    column('workstation', 'WORKSTATION', (team) => <span className="tr-workstation"><Monitor size={13} /> {team.workstation}</span>),
    column('account', 'ACCOUNT', (team) => <StatusBadge tone={team.account === 'Enabled' ? 'success' : 'danger'}>{team.account}</StatusBadge>),
    column('connection', 'CONNECTION', (team) => <StatusBadge tone={connectionTone(team.connection)}>{team.connection}</StatusBadge>),
    column('competition', 'COMPETITION', (team) => <StatusBadge tone={competitionTone(team.competition)}>{team.competition}</StatusBadge>),
    column('lastActivity', 'LAST ACTIVITY'), { key: 'actions', label: 'ACTIONS', render: (team) => <button type="button" className="tr-more" aria-label={`Actions for ${team.name}`} onClick={() => setDialog({ type: 'actions', team })}><Ellipsis size={19} /></button> },
  ];

  const onAction = (type, team) => setDialog({ type, team });
  const confirm = () => {
    const { type, team, password, workstation } = dialog;
    run(() => {
      if (type === 'disable' || type === 'enable') { adapter.setEnabled(team.id, type === 'enable'); setDialog(null); notify(`Account ${type === 'enable' ? 'enabled' : 'disabled'} in preview.`); }
      else if (type === 'terminate') { adapter.terminate(team.id); setDialog(null); notify('Mock session marked offline. No real session was terminated.'); }
      else if (type === 'delete') { adapter.remove(team.id); setDialog(null); notify('Team removed from the mock registry.'); }
      else if (type === 'reassignConfirm') { adapter.reassign(team.id, workstation); setDialog(null); notify('Workstation reassigned in preview.'); }
      else if (type === 'resetConfirm') { const updated = adapter.resetCredential(team.id); setDialog({ type: 'credential', team: updated, password }); notify('Fictional credential issued.'); }
    });
  };
  const markDistributed = () => run(() => {
    const updated = adapter.markDistributed(dialog.team.id);
    setDialog((current) => ({ ...current, team: updated }));
    notify('Credential distribution confirmed in preview.');
  });

  return <div className="tr-page">
    <div className="adm-page-head tr-page-head"><div><p>MANAGEMENT <span>/</span> TEAM REGISTRY</p><h1>Teams Management</h1><span>Manage team identities, credentials and workstation assignments.</span></div><div className="tr-head-actions"><button type="button" className="adm-button" onClick={() => { try { downloadRoster(teams); notify('Fictional roster exported without passwords.'); } catch { notify('The roster could not be exported in this browser.', true); } }}><Download size={15} /> Export roster</button><button type="button" className="adm-button adm-button--primary" onClick={() => setDialog({ type: 'create' })}><Plus size={16} /> Add team</button></div></div>
    <div className="tr-metrics">{stats.map((stat) => <StatCard key={stat.label} {...stat} />)}</div>
    <section className="adm-panel tr-registry">
      <header className="adm-panel__head"><div className="adm-panel__title"><span><Users size={17} /></span><div><h2>Team registry</h2><small>ADMINISTRATOR-MANAGED ACCOUNTS</small></div></div><span className="adm-panel__tag">FICTIONAL DATA</span></header>
      <div className="tr-toolbar"><SearchField label="Search team registry" value={query} onChange={setFilter(setQuery)} placeholder="Search team, member, ID or PC..." /><FilterSelect label="Connection status" value={connection} onChange={setFilter(setConnection)} options={CONNECTIONS} /><FilterSelect label="Account status" value={account} onChange={setFilter(setAccount)} options={ACCOUNTS} /><FilterSelect label="Competition status" value={competition} onChange={setFilter(setCompetition)} options={COMPETITIONS} /></div>
      <div className="tr-table-note">SCROLL TABLE HORIZONTALLY FOR ADDITIONAL FIELDS <span>·</span> ACTIONS STAY VISIBLE</div>
      <DataTable columns={columns} rows={rows} emptyMessage="Try a different search or filter." />
      <Pagination page={activePage} pageCount={pageCount} onChange={setPage} from={(activePage - 1) * pageSize + 1} to={Math.min(activePage * pageSize, filtered.length)} total={filtered.length} />
    </section>
    <p className="tr-footnote"><ShieldCheck size={14} /> MOCK REGISTRY · CHANGES ARE TEMPORARY · OFFICIAL STATISTICS ARE READ ONLY</p>
    {dialog?.type === 'create' && <TeamForm key="create" nextId={adapter.nextId()} teams={teams} onClose={close} onSave={(fields) => { const created = adapter.create(fields); refresh(); setDialog({ type: 'credential', team: created, password: fields.password }); notify('Fictional team created. Issue its one-time credential.'); }} />}
    {dialog?.type === 'edit' && <TeamForm key={`edit-${dialog.team.id}`} team={dialog.team} teams={teams} onClose={close} onSave={(fields) => { adapter.update(dialog.team.id, fields); refresh(); close(); notify('Team identity updated in preview.'); }} />}
    {dialog?.type === 'details' && <TeamDetails team={dialog.team} onClose={close} onAction={onAction} />}
    {dialog?.type === 'actions' && <ActionsDialog team={dialog.team} onClose={close} onAction={onAction} />}
    {dialog?.type === 'reset' && <ResetForm team={dialog.team} onClose={close} onNext={(password) => setDialog({ ...dialog, type: 'resetConfirm', password })} />}
    {dialog?.type === 'reassign' && <ReassignForm team={dialog.team} teams={teams} onClose={close} onNext={(workstation) => setDialog({ ...dialog, type: 'reassignConfirm', workstation })} />}
    {dialog?.type === 'credential' && <CredentialDialog team={dialog.team} password={dialog.password} onClose={close} onDistributed={markDistributed} notify={notify} />}
    {dialog?.type === 'distribution' && <DistributionDialog team={dialog.team} onClose={close} onDistributed={markDistributed} onReset={() => setDialog({ type: 'reset', team: dialog.team })} />}
    {dialog?.type === 'delete' && dialog.team.hasOfficialRecords && <Modal title="Deletion unavailable" onClose={close}><div className="adm-modal__body"><p>This team has official competition records. Deletion is blocked in this preview; a future backend must enforce the applicable retention policy.</p></div><footer><button className="adm-button" type="button" onClick={close}>Close</button></footer></Modal>}
    {dialog && actionText[dialog.type] && !(dialog.type === 'delete' && dialog.team.hasOfficialRecords) && <ConfirmDialog title={actionText[dialog.type][0]} confirmLabel={actionText[dialog.type][1]} description={`${dialog.team.name}: ${actionText[dialog.type][2]}${dialog.type === 'reassignConfirm' ? ` New workstation: ${dialog.workstation}.` : ''}`} onClose={close} onConfirm={confirm} />}
    <Toast message={notice?.message} tone={notice?.tone} onDismiss={() => setNotice(null)} />
  </div>;
}
