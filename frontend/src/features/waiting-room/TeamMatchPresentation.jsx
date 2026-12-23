import { useState } from 'react';
import BattleIntro from '../../components/battle-intro/BattleIntro';
import BattleVictory from '../../components/battle-victory/BattleVictory';
import IntroAnimation from '../../components/IntroAnimation';
import { participantOpeningReady } from '../admin/competition/competitionMock';
import '../battle-intro/BattleIntroPreview.css';

export default function TeamMatchPresentation({ presentation, competition, now, roster, children }) {
  const [dismissed, setDismissed] = useState(null);
  const opening = competition?.phase === 'opening' && Number.isFinite(competition.participantOpeningAt) && !participantOpeningReady(competition, now);
  const openingKey = `opening:${competition?.participantOpeningAt}`;
  if (opening && dismissed !== openingKey) return <main className="bip-shell wr-presentation" data-presentation="opening">
    <div className="bip-stage">
      <IntroAnimation key={openingKey} style={{ position: 'absolute', inset: 0 }} onComplete={() => setDismissed(openingKey)} />
    </div>
    <footer className="bip-dock"><span className="bip-dock__chip">DEVELOPMENT MOCK · PARTICIPANT OPENING</span></footer>
  </main>;
  if (!presentation) return children;
  const { match, type, start, duration, eliminated } = presentation;
  const key = `${type}:${match.id}:${start}`;
  if (dismissed === key) return children;
  const dismiss = () => setDismissed(key);
  const team = (slot) => {
    const profile = roster.find(({ id }) => id === slot.team.id);
    return { id: slot.team.id, name: profile?.name ?? slot.team.name, logo: profile?.emblem ?? slot.team.emblem, members: profile?.members, biometric: 'MOCK IDENTITY' };
  };
  const props = {
    teamA: team(match.home), teamB: team(match.away), matchId: match.id, round: match.round,
    duration, sharedStart: start, soundEnabled: false, onComplete: dismiss,
  };
  return <main className="bip-shell wr-presentation" data-team-match={match.id} data-presentation={type}>
    <div className="bip-stage">
      {type === 'intro' ? <BattleIntro key={key} {...props} /> : <BattleVictory key={key} {...props}
        winner={match.winner === 'home' ? 'a' : 'b'} eliminated={eliminated} scoreA={match.home.score} scoreB={match.away.score} />}
    </div>
    <footer className="bip-dock">
      <span className="bip-dock__chip">DEVELOPMENT MOCK · {type === 'intro' ? 'ASSIGNED MATCH' : 'CONFIRMED MATCH RESULT'}</span>
      <button type="button" className="bip-dock__replay" onClick={dismiss}>Dismiss presentation</button>
    </footer>
  </main>;
}
