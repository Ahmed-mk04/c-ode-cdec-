import { useCallback, useState } from 'react';
import { Eye, RotateCcw, ShieldCheck } from 'lucide-react';
import BattleIntro from '../../components/battle-intro/BattleIntro';
import { unlockBattleIntroAudio } from '../../components/battle-intro/battleIntroAudio';
import {
  MATCH_PREVIEW,
  TEAM_A_PREVIEW,
  TEAM_B_PREVIEW,
} from './previewData';
import './BattleIntroPreview.css';

/**
 * Standalone preview for the reusable <BattleIntro /> component.
 * The dock below the cinematic only carries a Replay button and status text;
 * all playback controls and visuals inside the cinematic belong to the
 * component itself. No navigation to the Arena is wired here.
 */
export default function BattleIntroPreview() {
  const [runId, setRunId] = useState(0);
  const [complete, setComplete] = useState(false);

  const handleComplete = useCallback(() => {
    setComplete(true);
  }, []);

  const handleReplay = useCallback(() => {
    // The click is the user gesture that lets the synthesized audio start.
    unlockBattleIntroAudio();
    setComplete(false);
    setRunId((id) => id + 1);
  }, []);

  return (
    <div className="bip-shell" data-testid="battle-intro-preview">
      <div className="bip-stage">
        <BattleIntro
          key={runId}
          teamA={TEAM_A_PREVIEW}
          teamB={TEAM_B_PREVIEW}
          matchId={MATCH_PREVIEW.matchId}
          round={MATCH_PREVIEW.round}
          competition={MATCH_PREVIEW.competition}
          duration={MATCH_PREVIEW.duration}
          soundEnabled
          onComplete={handleComplete}
        />
      </div>

      <footer className="bip-dock" aria-label="Preview controls">
        <div className="bip-dock__meta">
          <span className="bip-dock__chip">
            <Eye size={12} strokeWidth={2.2} aria-hidden="true" />
            Preview · mock data
          </span>
          <span className="bip-dock__status" role="status" aria-live="polite">
            <i
              className={`bip-dock__dot${complete ? ' bip-dock__dot--done' : ''}`}
              aria-hidden="true"
            />
            {complete
              ? `Sequence complete · match ${MATCH_PREVIEW.matchId} ready for review`
              : 'Sequence in progress'}
          </span>
        </div>

        <div className="bip-dock__right">
          <span className="bip-dock__note">
            <ShieldCheck size={12} strokeWidth={2.2} aria-hidden="true" />
            No Arena navigation
          </span>
          <button
            type="button"
            className="bip-dock__replay"
            onClick={handleReplay}
            aria-label="Replay battle intro sequence"
          >
            <RotateCcw size={14} strokeWidth={2.3} aria-hidden="true" />
            Replay sequence
          </button>
        </div>
      </footer>
    </div>
  );
}
