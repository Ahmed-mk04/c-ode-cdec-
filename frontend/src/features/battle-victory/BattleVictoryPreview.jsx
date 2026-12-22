import { useState } from 'react';
import BattleVictory, { unlockVictoryAudio } from '../../components/battle-victory/BattleVictory';
import { TEAM_A_PREVIEW, TEAM_B_PREVIEW } from '../battle-intro/previewData';
import '../battle-intro/BattleIntroPreview.css';
import './BattleVictoryPreview.css';

export default function BattleVictoryPreview() {
  const [run, setRun] = useState(0);
  const [winner, setWinner] = useState('a');
  const [done, setDone] = useState(false);
  const replay = (side) => {
    unlockVictoryAudio();
    setWinner(side);
    setDone(false);
    setRun((value) => value + 1);
  };
  return (
    <main className="bip-shell">
      <div className="bip-stage">
        <BattleVictory key={run} teamA={TEAM_A_PREVIEW} teamB={TEAM_B_PREVIEW} scoreA={850} scoreB={620} winner={winner} matchId="04" round="QUARTER FINAL" onComplete={() => setDone(true)} />
      </div>
      <footer className="bip-dock bv-preview-dock">
        <span className="bip-dock__status" role="status">{done ? 'SEQUENCE COMPLETE' : 'PREVIEW // SEQUENCE IN PROGRESS'}</span>
        <div className="bv-preview-controls">
          <button className="bip-dock__replay" type="button" onClick={() => replay(winner)}>Replay</button>
          <button className="bip-dock__replay" type="button" aria-pressed={winner === 'a'} onClick={() => replay('a')}>SHADOW wins</button>
          <button className="bip-dock__replay" type="button" aria-pressed={winner === 'b'} onClick={() => replay('b')}>PHANTOM wins</button>
        </div>
      </footer>
    </main>
  );
}
