import { useEffect, useState } from 'react';
import { competitionAdapter, teamsAdapter } from '../admin/sharedMock';
import ArenaEditor from './ArenaEditor';

export default function SharedPractice() {
  const [, refresh] = useState(0);
  useEffect(() => {
    const update = () => refresh((version) => version + 1);
    const unsubscribe = [competitionAdapter.subscribe(update), teamsAdapter.subscribe(update)];
    return () => unsubscribe.forEach((cancel) => cancel());
  }, []);
  const selected = new URLSearchParams(window.location.search).get('team');
  const roster = teamsAdapter.list();
  const team = selected == null ? roster[0] : roster.find(({ id }) => id === selected);
  if (!team || !competitionAdapter.snapshot().practiceEnabled) return <main>Practice unavailable.</main>;
  return <ArenaEditor key={team.id} practice teamKey={`practice-${team.id}`} />;
}
