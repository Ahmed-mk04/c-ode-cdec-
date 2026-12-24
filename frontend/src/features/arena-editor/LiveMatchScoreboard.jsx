import { createPortal } from 'react-dom';
import TeamEmblem from '../my-team/TeamEmblem';
import ScoreboardBoundary from './ScoreboardBoundary';

export default function LiveMatchScoreboard({ data }) {
  if (!data?.visible) return null;
  return createPortal(<ScoreboardBoundary>
    <section className={`ae-match-scoreboard ae-footer-scoreboard${data.suddenDeath ? ' ae-scoreboard-sudden-death' : ''}`} aria-label="Live head-to-head scoreboard">
      <div className="ae-match-score-grid">
        <div className="ae-match-round">{data.suddenDeath ? 'SUDDEN DEATH' : data.round}</div>
        <div className="ae-match-side ae-match-side--team">
          <TeamEmblem team={data.team} decorative size={28} className="ae-match-emblem" />
          <span className="ae-match-identity"><strong title={data.team.name}>{data.team.name}</strong></span>
          <b className="ae-match-score">{data.teamScore}</b>
        </div>
        <span className="ae-match-versus" aria-hidden="true">VS</span>
        <div className="ae-match-side ae-match-side--opponent">
          <b className="ae-match-score">{data.opponentScore}</b>
          <span className="ae-match-identity"><strong title={data.opponent.name}>{data.opponent.name}</strong></span>
          <TeamEmblem team={data.opponent} decorative size={28} className="ae-match-emblem" />
        </div>
      </div>
      <div className="ae-match-compare" aria-hidden="true"><span style={{ width: `${data.share}%` }} /></div>
    </section>
  </ScoreboardBoundary>, document.body);
}
