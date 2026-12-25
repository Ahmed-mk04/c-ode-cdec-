import { useEffect, useRef, useState } from 'react';
import BattleIntro from '../../components/battle-intro/BattleIntro.jsx';
import { competitionAdapter, teamsAdapter, tournamentAdapter } from '../admin/sharedMock.js';
import { markTeamVSSeen, teamVSIntro } from './teamVSIntro.js';
import '../battle-intro/BattleIntroPreview.css';
import './teamVSIntro.css';
import { wording } from '../../live/mode.js';

export default function TeamVSIntro({ teamId, onActiveChange }) {
  const [, refresh] = useState(0);
  const activeKey = useRef(null);
  useEffect(() => {
    const update = () => refresh((value) => value + 1);
    const unsubscribers = [competitionAdapter, tournamentAdapter, teamsAdapter].map((adapter) => adapter.subscribe(update));
    const timer = window.setInterval(update, 250);
    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      window.clearInterval(timer);
    };
  }, []);
  const roster = teamsAdapter.list();
  const team = roster.find((item) => item.id === teamId);
  const presentation = teamVSIntro({
    team, competition: competitionAdapter.snapshot(), tournament: tournamentAdapter.snapshot(),
    now: Date.now(), storage: window.sessionStorage, activeKey: activeKey.current,
  });
  const key = presentation?.key;
  activeKey.current = key ?? null;
  useEffect(() => {
    onActiveChange(Boolean(key));
    if (key) markTeamVSSeen(key, window.sessionStorage);
    return () => onActiveChange(false);
  }, [key, onActiveChange]);
  if (!presentation) return null;
  const { match, start, duration } = presentation;
  const profile = (slot) => {
    const current = roster.find((item) => item.id === slot.team.id);
    return {
      id: slot.team.id, name: current?.name ?? slot.team.name,
      logo: current?.emblem ?? slot.team.emblem, members: current?.members, biometric: wording('MOCK IDENTITY', 'IDENTITY CONFIRMED'),
    };
  };
  return <main className="bip-shell wr-presentation team-vs-intro" data-presentation="intro" data-team-match={match.id}
    aria-label={`${match.home.team.name} versus ${match.away.team.name}`}>
    <div className="bip-stage">
      <BattleIntro key={key} teamA={profile(match.home)} teamB={profile(match.away)}
        matchId={match.id} round={match.round} sharedStart={start} duration={duration} />
    </div>
    <footer className="bip-dock"><span className="bip-dock__chip">{wording('DEVELOPMENT MOCK · ASSIGNED MATCH', 'C-ODE · ASSIGNED MATCH')}</span></footer>
  </main>;
}
