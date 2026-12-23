import { useEffect, useState } from 'react';
import { competitionAdapter, teamsAdapter, tournamentAdapter } from '../admin/sharedMock';
import WaitingRoom from './WaitingRoom';
import TeamMatchPresentation from './TeamMatchPresentation';
import { matchPresentation, sharedWaitingData } from './sharedWaitingData';

export function SharedWaitingView({ team, roster, competition, tournament, practice, now, inArena = false }) {
  if (!team) return <main className="wr"><div className="wr__wrap">Development mock team unavailable.</div></main>;
  const data = sharedWaitingData({ competition, tournament, team, roster, practice, now });
  if (inArena && data.context.message) {
    data.context.message = 'No official case is open for your team. This workspace will open automatically when a case becomes available.';
    data.context.progressLabel = 'AWAITING AN AVAILABLE CASE';
  }
  const go = (path) => () => {
    const params = new URLSearchParams({ team: team.id });
    if (practice) params.set('practice', '1');
    window.location.assign(`${path}?${params}`);
  };
  return <WaitingRoom data={data} actions={{ rules: go('/rules'), team: go('/team'), rankings: go('/leaderboard'), practice: go('/practice') }} />;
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
  const practice = competition.practiceEnabled;
  const now = Date.now();
  const presentation = matchPresentation({ competition, tournament, team, now });
  return <TeamMatchPresentation key={team?.id} presentation={presentation} competition={team ? competition : undefined} now={now} roster={roster}>
    <SharedWaitingView {...{ team, roster, competition, tournament, practice, now }} />
  </TeamMatchPresentation>;
}
