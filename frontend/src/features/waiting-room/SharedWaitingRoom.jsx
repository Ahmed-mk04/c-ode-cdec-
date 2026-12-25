import { useEffect, useState } from 'react';
import { competitionAdapter, teamsAdapter, tournamentAdapter } from '../admin/sharedMock';
import WaitingRoom from './WaitingRoom';
import TeamMatchPresentation from './TeamMatchPresentation';
import { sharedWaitingData } from './sharedWaitingData';
import { wording } from '../../live/mode.js';

export function SharedWaitingView({ team, roster, competition, tournament, now, inArena = false }) {
  if (!team) return <main className="wr"><div className="wr__wrap">{wording('Development mock team unavailable.', 'Team unavailable.')}</div></main>;
  const data = sharedWaitingData({ competition, tournament, team, roster, now });
  if (inArena && data.context.message) {
    data.context.message = 'No official case is open for your team. This workspace will open automatically when a case becomes available.';
    data.context.progressLabel = 'AWAITING AN AVAILABLE CASE';
  }
  return <WaitingRoom data={data} />;
}

export default function SharedWaitingRoom() {
  const [, refresh] = useState(0);
  useEffect(() => {
    const update = () => refresh((value) => value + 1);
    const unsubscribes = [competitionAdapter, teamsAdapter, tournamentAdapter].map((adapter) => adapter.subscribe(update));
    const timer = window.setInterval(update, 500);
    window.addEventListener('popstate', update);
    return () => {
      unsubscribes.forEach((unsubscribe) => unsubscribe());
      window.clearInterval(timer);
      window.removeEventListener('popstate', update);
    };
  }, []);

  const query = new URLSearchParams(window.location.search);
  const roster = teamsAdapter.list();
  const selected = query.get('team');
  const team = selected == null ? roster[0] : roster.find(({ id }) => id === selected);
  const competition = competitionAdapter.snapshot();
  const tournament = tournamentAdapter.snapshot();
  const now = Date.now();
  return <TeamMatchPresentation key={team?.id} competition={team ? competition : undefined} now={now}>
    <SharedWaitingView {...{ team, roster, competition, tournament, now }} />
  </TeamMatchPresentation>;
}
