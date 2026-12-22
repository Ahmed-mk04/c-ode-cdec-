import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Construction } from 'lucide-react';
import AdminDashboard from './AdminDashboard';
import AdminShell from './AdminShell';
import { ConfirmDialog, SelectField, Toast } from './AdminUI';
import { ADMIN_NAVIGATION } from './adminNavigation';
import { MOCK_DASHBOARD, MOCK_STATES } from './mockAdminData';
import TeamsManagement from './teams/TeamsManagement';
import { createMockTeamsAdapter } from './teams/mockTeamsAdapter';
import ChallengesManagement from './challenges/ChallengesManagement';
import { createChallengeAdapter } from './challenges/challengeModel';
import './Admin.css';

const ACTIONS = {
  start: { title: 'Start competition?', confirm: 'Confirm mock start', description: 'Starting the competition is a consequential command. Confirm this simulated action to inspect the approval flow.' },
  pause: { title: 'Pause competition?', confirm: 'Confirm mock pause', description: 'Pausing a competition affects active teams. Confirm this simulated action to inspect the approval flow.' },
  resume: { title: 'Resume competition?', confirm: 'Confirm mock resume', description: 'Resuming a competition affects active teams. Confirm this simulated action to inspect the approval flow.' },
  wave: { title: 'Unlock next challenge wave?', confirm: 'Confirm mock unlock', description: 'Unlocking a wave changes challenge availability. Confirm this simulated action to inspect the approval flow.' },
};

export default function AdminPreview({ initialView = 'dashboard' }) {
  const [view, setView] = useState(initialView);
  const [teamsAdapter] = useState(createMockTeamsAdapter);
  const [challengesAdapter] = useState(createChallengeAdapter);
  const [snapshot, setSnapshot] = useState('running');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const closeDialog = useCallback(() => setDialog(null), []);
  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const navigate = useCallback((next) => {
    setView(next);
    const path = ['teams', 'challenges'].includes(next) ? `/preview/admin/${next}` : '/preview/admin';
    if (window.location.pathname !== path) window.history.pushState(null, '', path);
  }, []);
  useEffect(() => {
    const sync = () => {
      const segment = window.location.pathname.replace(/\/+$/, '').split('/').pop();
      setView(['teams', 'challenges'].includes(segment) ? segment : 'dashboard');
    };
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);
  const competition = MOCK_STATES[snapshot];
  const current = ADMIN_NAVIGATION.flatMap((group) => group.items).find((item) => item.id === view);

  return <>
    <AdminShell operator={MOCK_DASHBOARD.operator} connection={MOCK_DASHBOARD.connection} competition={competition} currentView={view} onNavigate={navigate} collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} mobileOpen={mobileOpen} onMobileClose={closeMobile} onMobileOpen={() => setMobileOpen(true)} onNotifications={() => setToast('No notifications in this mock preview.')}>
      <div className="adm-preview-bar"><span><i /> DEVELOPMENT PREVIEW <b>·</b> NO LIVE CONNECTION OR CONTROLS</span><SelectField label="MOCK COMPETITION STATE" value={snapshot} onChange={setSnapshot} options={Object.entries(MOCK_STATES).map(([value, item]) => ({ value, label: item.label }))} /></div>
      {view === 'dashboard'
        ? <AdminDashboard data={MOCK_DASHBOARD} competition={competition} onAction={setDialog} onNavigate={navigate} search={search} setSearch={setSearch} filter={filter} setFilter={setFilter} page={page} setPage={setPage} />
        : view === 'teams' ? <TeamsManagement adapter={teamsAdapter} />
          : view === 'challenges' ? <ChallengesManagement adapter={challengesAdapter} />
          : <section className="adm-placeholder"><span><Construction size={24} /></span><p>MODULE // DEVELOPMENT PLACEHOLDER</p><h1>{current?.label}</h1><div>This administration module is not implemented. No competition data or controls are connected.</div><button type="button" className="adm-button" onClick={() => navigate('dashboard')}><ArrowLeft size={15} /> Back to dashboard</button></section>}
    </AdminShell>
    {dialog && <ConfirmDialog title={ACTIONS[dialog].title} description={ACTIONS[dialog].description} confirmLabel={ACTIONS[dialog].confirm} onClose={closeDialog} onConfirm={() => { setDialog(null); setToast('Mock action confirmed. No competition state was changed.'); }} />}
    <Toast message={toast} onDismiss={() => setToast('')} />
  </>;
}
