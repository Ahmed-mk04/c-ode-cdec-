import { useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import { challengesAdapter, competitionAdapter, mockStorageError, teamsAdapter, tournamentAdapter } from '../admin/sharedMock';
import MyTeamPage from './MyTeamPage';
import { sharedTeamProfile } from './sharedTeamProfile';
import { LIVE, wording } from '../../live/mode.js';

export default function SharedMyTeam() {
  const [, refresh] = useState(0);
  useEffect(() => {
    const update = () => refresh((value) => value + 1);
    const unsubscribes = [challengesAdapter, competitionAdapter, teamsAdapter, tournamentAdapter].map((adapter) => adapter.subscribe(update));
    const timer = window.setInterval(update, 1000);
    window.addEventListener('popstate', update);
    return () => {
      unsubscribes.forEach((unsubscribe) => unsubscribe());
      window.clearInterval(timer);
      window.removeEventListener('popstate', update);
    };
  }, []);

  const roster = teamsAdapter.list();
  const selected = new URLSearchParams(window.location.search).get('team');
  const team = selected === null ? roster[0] : roster.find(({ id }) => id === selected);
  if (!team) return <main className="myteam"><div className="myteam__wrap">{wording('Development mock team unavailable.', 'Team unavailable.')}</div></main>;
  const profile = sharedTeamProfile({
    team, roster, competition: competitionAdapter.snapshot(), tournament: tournamentAdapter.snapshot(),
    published: challengesAdapter.publicList(), now: Date.now(),
  });
  return <MyTeamPage profile={profile} sharedMock={!LIVE} historyKey={team.id}
    previewBadge={<span className="myteam__demo"><Eye size={14} aria-hidden="true" /> {wording('DEVELOPMENT MOCK', 'TEAM')} <b>{team.id}</b></span>}
    previewNotice={mockStorageError
      ? <span role="alert">{mockStorageError}</span>
      : <span>{wording('SHARED MOCK DATA', 'OFFICIAL DATA')} <b>•</b> {wording('NO BACKEND CONNECTED', 'LIVE CONNECTION')}</span>} />;
}
