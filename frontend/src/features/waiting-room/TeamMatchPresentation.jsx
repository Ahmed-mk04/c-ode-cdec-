import { useState } from 'react';
import IntroAnimation from '../../components/IntroAnimation';
import { participantOpeningReady } from '../admin/competition/competitionMock';
import '../battle-intro/BattleIntroPreview.css';
import { wording } from '../../live/mode.js';

export default function TeamMatchPresentation({ competition, now, children }) {
  const [dismissed, setDismissed] = useState(null);
  const opening = competition?.phase === 'opening' && Number.isFinite(competition.participantOpeningAt) && !participantOpeningReady(competition, now);
  const openingKey = `opening:${competition?.participantOpeningAt}`;
  if (opening && dismissed !== openingKey) return <main className="bip-shell wr-presentation" data-presentation="opening">
    <div className="bip-stage">
      <IntroAnimation key={openingKey} style={{ position: 'absolute', inset: 0 }} onComplete={() => setDismissed(openingKey)} />
    </div>
    <footer className="bip-dock"><span className="bip-dock__chip">{wording('DEVELOPMENT MOCK · PARTICIPANT OPENING', 'C-ODE · PARTICIPANT OPENING')}</span></footer>
  </main>;
  return children;
}
