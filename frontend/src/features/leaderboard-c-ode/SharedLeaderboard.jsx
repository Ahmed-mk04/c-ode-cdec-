import { useCallback, useEffect, useState } from 'react';
import LeaderboardCOdePreview from './LeaderboardCOdePreview';
import { demoPhases } from './previewData';
import { competitionAdapter, mockStorageError, teamsAdapter } from '../admin/sharedMock';
import { AdjustmentForm, AdjustmentHistory } from '../admin/competition/LeaderboardManagement';
import { Toast } from '../admin/AdminUI';
import { isMockRulesAdmin } from '../protocol/rulesRole';
import { rankActiveTeams } from './sharedStandings';
import '../admin/Admin.css';
import './sharedLeaderboard.css';

export default function SharedLeaderboard() {
  const [, refresh] = useState(0);
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState(false);
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState(() => window.location.search);
  const close = useCallback(() => setSelected(null), []);
  const closeHistory = useCallback(() => setHistory(false), []);
  useEffect(() => {
    const update = () => refresh((value) => value + 1);
    const unsubscribe = competitionAdapter.subscribe(update);
    const unsubscribeTeams = teamsAdapter.subscribe(update);
    const sync = () => setSearch(window.location.search);
    window.addEventListener('popstate', sync);
    return () => { unsubscribe(); unsubscribeTeams(); window.removeEventListener('popstate', sync); };
  }, []);
  if (!import.meta.env.DEV) return <main>Standings unavailable until an authorized competition source is connected.</main>;
  const admin = isMockRulesAdmin(search, true);
  const state = competitionAdapter.snapshot();
  const roster = teamsAdapter.list();
  const entries = rankActiveTeams(state.teams, state, roster).map((team) => ({ ...roster.find((item) => item.id === team.id), ...team }));
  const confirm = async (id, delta, reason, before) => {
    await competitionAdapter.adjust(id, delta, reason, before);
    setSelected(null);
    setNotice('Mock score adjustment recorded.');
  };
  const phases = demoPhases.map((phase) => ({ ...phase, detail: 'Demo simulation' }));
  return <>
    {mockStorageError && <p role="alert" className="clb-storage-error">{mockStorageError}</p>}
    <LeaderboardCOdePreview shared entries={entries} phases={phases} currentTeamId={null}
      stats={{ registeredTeams: entries.length, participants: entries.reduce((sum, team) => sum + (team.members?.length || 0), 0) }}
      onEditPoints={admin ? (team) => { setNotice(''); setSelected(team); } : undefined} onHistory={admin ? () => { setNotice(''); setHistory(true); } : undefined} />
    {admin && selected && <AdjustmentForm key={selected.id} team={selected} onClose={close} onConfirm={confirm} />}
    {admin && history && <AdjustmentHistory records={state.transactions.filter((item) => item.type === 'adjustment')} teams={state.teams} onClose={closeHistory} />}
    <Toast message={notice} onDismiss={() => setNotice('')} />
  </>;
}
