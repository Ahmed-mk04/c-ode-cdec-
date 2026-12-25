import { useCallback, useEffect, useState } from 'react';
import LeaderboardCOdePreview from './LeaderboardCOdePreview';
import { demoPhases } from './previewData';
import { challengesAdapter, competitionAdapter, mockStorageError, teamsAdapter } from '../admin/sharedMock';
import { AdjustmentForm, AdjustmentHistory } from '../admin/competition/LeaderboardManagement';
import { Toast } from '../admin/AdminUI';
import { isMockRulesAdmin } from '../protocol/rulesRole';
import { rankActiveTeams } from './sharedStandings';
import '../admin/Admin.css';
import './sharedLeaderboard.css';
import { competitionClock } from '../admin/competition/competitionClock';
import { competitionPhaseLabel } from '../my-team/sharedTeamProfile';
import { AVAILABLE, LIVE, wording } from '../../live/mode.js';
import { session } from '../../live/session.js';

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
  if (!AVAILABLE) return <main>Standings unavailable until an authorized competition source is connected.</main>;
  const admin = isMockRulesAdmin(search, true);
  const state = competitionAdapter.snapshot();
  const roster = teamsAdapter.list();
  const entries = rankActiveTeams(state.teams, state, roster).map((team) => ({ ...roster.find((item) => item.id === team.id), ...team }));
  const confirm = async (id, delta, reason, before) => {
    await competitionAdapter.adjust(id, delta, reason, before);
    setSelected(null);
    setNotice(wording('Mock score adjustment recorded.', 'Score adjustment recorded.'));
  };
  const currentPhase = { knockout: 'knockout', completed: 'grand-final' }[state.phase] ?? (state.phase === 'preparation' ? 'case-briefing' : 'global-ranking');
  const phases = demoPhases.map((phase, index) => LIVE
    ? { ...phase, ...(phase.id === 'registration' ? { detail: `${entries.length} teams confirmed` } : {}),
      status: ['complete', 'current', 'upcoming'][1 + Math.sign(index - demoPhases.findIndex(({ id }) => id === currentPhase))] }
    : { ...phase, detail: 'Demo simulation' });
  const live = LIVE ? {
    clock: () => competitionClock(competitionAdapter.snapshot(), Date.now()), phaseLabel: competitionPhaseLabel(state.phase),
    problemsTotal: challengesAdapter.publicList().filter((challenge) => !['knockout', 'sudden-death'].includes(challenge.phase)).length,
  } : null;
  return <>
    {mockStorageError && <p role="alert" className="clb-storage-error">{mockStorageError}</p>}
    <LeaderboardCOdePreview shared entries={entries} phases={phases} currentTeamId={LIVE ? session().team?.id ?? null : null}
      {...(live ? { live, currentPhaseId: currentPhase, updatedLabel: null } : {})}
      stats={{ registeredTeams: entries.length, participants: entries.reduce((sum, team) => sum + (team.members?.length || 0), 0) }}
      onEditPoints={admin ? (team) => { setNotice(''); setSelected(team); } : undefined} onHistory={admin ? () => { setNotice(''); setHistory(true); } : undefined} />
    {admin && selected && <AdjustmentForm key={selected.id} team={selected} onClose={close} onConfirm={confirm} />}
    {admin && history && <AdjustmentHistory records={state.transactions.filter((item) => item.type === 'adjustment')} teams={state.teams} onClose={closeHistory} />}
    <Toast message={notice} onDismiss={() => setNotice('')} />
  </>;
}
