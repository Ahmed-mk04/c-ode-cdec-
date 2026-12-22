import { useState } from 'react';
import PhaseLeaderReveal from '../../components/phase-leader/PhaseLeaderReveal';
import { unlockPhaseLeaderAudio } from '../../components/phase-leader/phaseLeaderAudio';
import { cinematicStandings, cinematicConfig } from '../leaderboard-cinematic/previewData';
import '../battle-intro/BattleIntroPreview.css';

const leader = cinematicStandings.find((team) => team.name === 'Cipher Works');

export default function PhaseLeaderPreview() {
  const [run, setRun] = useState(0);
  const [done, setDone] = useState(false);
  const replay = () => {
    unlockPhaseLeaderAudio();
    setDone(false);
    setRun((value) => value + 1);
  };
  return (
    <main className="bip-shell">
      <div className="bip-stage">
        <PhaseLeaderReveal key={run} teamName={leader.name} teamLogo="/images/phase-leader/cipher-works.svg" members={leader.members} rank={leader.rank} points={leader.points} solved={leader.solved} totalChallenges={cinematicConfig.problemsTotal} phaseName="PHASE ONE" seed="HIGH SEED" onComplete={() => setDone(true)} />
      </div>
      <footer className="bip-dock">
        <span className="bip-dock__status" role="status">{done ? 'SEQUENCE COMPLETE' : 'PREVIEW // FICTIONAL STANDINGS'}</span>
        <button className="bip-dock__replay" type="button" onClick={replay}>Replay sequence</button>
      </footer>
    </main>
  );
}
