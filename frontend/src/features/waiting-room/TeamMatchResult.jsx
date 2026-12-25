import { useEffect, useRef, useState } from 'react';
import BattleVictory from '../../components/battle-victory/BattleVictory.jsx';
import { competitionAdapter, teamsAdapter, tournamentAdapter } from '../admin/sharedMock.js';
import { playTeamResult } from './teamMatchResult.js';
import '../battle-intro/BattleIntroPreview.css';
import './teamVSIntro.css';
import { wording } from '../../live/mode.js';

export default function TeamMatchResult({ teamId, onActiveChange }) {
  const [presentation, setPresentation] = useState(null);
  const finish = useRef(null);
  useEffect(() => {
    let cancelled = false;
    let busy = false;
    const claim = async () => {
      if (cancelled || busy || document.visibilityState !== 'visible') return;
      busy = true;
      try {
        await playTeamResult({
          teamId, locks: navigator.locks, storage: window.localStorage,
          shouldPlay: () => !cancelled && document.visibilityState === 'visible',
          snapshot: () => {
            tournamentAdapter.refresh();
            competitionAdapter.refreshScores();
            teamsAdapter.refresh();
            return { team: teamsAdapter.list().find((entry) => entry.id === teamId),
              competition: competitionAdapter.snapshot(), tournament: tournamentAdapter.snapshot() };
          }, start: (next, resolve) => {
            if (cancelled || document.visibilityState !== 'visible') { resolve(false); return; }
            finish.current = resolve;
            // Pause the participant soundtrack before BattleVictory mounts.
            onActiveChange(true);
            setPresentation(next);
          },
        });
      } catch (error) {
        console.error('Unable to claim participant result:', error);
      } finally {
        busy = false;
        if (!cancelled) setPresentation(null);
      }
    };
    const update = () => { void claim(); };
    const visibility = () => {
      if (document.visibilityState === 'visible') update();
      else {
        // A hidden tab must not hold the participant claim while its animation
        // frames are suspended. The visible tab can recover the PLAYING event.
        finish.current?.(false);
        finish.current = null;
        setPresentation(null);
      }
    };
    const unsubscribers = [competitionAdapter, tournamentAdapter, teamsAdapter].map((adapter) => adapter.subscribe(update));
    const timer = window.setInterval(update, 500);
    document.addEventListener('visibilitychange', visibility);
    update();
    return () => {
      cancelled = true;
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', visibility);
      finish.current?.(false);
      finish.current = null;
      setPresentation(null);
    };
  }, [teamId, onActiveChange]);
  useEffect(() => {
    onActiveChange(Boolean(presentation));
    return () => onActiveChange(false);
  }, [presentation, onActiveChange]);
  if (!presentation) return null;
  const { match, duration, eliminated, transferred, key } = presentation;
  const roster = teamsAdapter.list();
  const profile = (slot) => {
    const current = roster.find((item) => item.id === slot.team.id);
    return { id: slot.team.id, name: current?.name ?? slot.team.name,
      logo: current?.emblem ?? slot.team.emblem, members: current?.members, biometric: wording('MOCK IDENTITY', 'IDENTITY CONFIRMED') };
  };
  return <main className="bip-shell wr-presentation team-result-intro" data-presentation="result" data-team-match={match.id}>
    <div className="bip-stage">
      <BattleVictory key={key} teamA={profile(match.home)} teamB={profile(match.away)}
        winner={match.winner === 'home' ? 'a' : 'b'} matchId={match.id} round={match.round}
        scoreA={match.home.score} scoreB={match.away.score} eliminated={eliminated}
        defeatLabel={transferred ? 'TRANSFERRED' : undefined}
        defeatDetail={transferred ? 'TO LOSERS BRACKET' : undefined}
        duration={duration} onComplete={() => { finish.current?.(true); finish.current = null; }} />
    </div>
    <footer className="bip-dock"><span className="bip-dock__chip">{wording('DEVELOPMENT MOCK · CONFIRMED MATCH RESULT', 'C-ODE · CONFIRMED MATCH RESULT')}</span></footer>
  </main>;
}
