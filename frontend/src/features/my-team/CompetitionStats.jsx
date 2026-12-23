import { Activity, CheckCircle2, Crosshair, FileCheck2, Send, Trophy } from 'lucide-react';
import DossierPanel from './DossierPanel';
import StatTile from './StatTile';

const number = (value) => Number.isFinite(value) ? value.toLocaleString('en-US') : '—';

export default function CompetitionStats({ statistics, competition, sharedMock = false }) {
  const { rank, rankTotal, points, solved, submissions, progress } = statistics;
  const pending = competition.state === 'before-competition';

  return (
    <DossierPanel
      icon={Activity}
      kicker={sharedMock ? 'SHARED MOCK COMPETITION RECORD' : 'OFFICIAL COMPETITION RECORD'}
      title="Investigation statistics"
      aside={<span className="mt-section-tag">{competition.phaseLabel}</span>}
      className="mt-stats"
    >
      <div className="mt-stats__body">
        <div className="mt-stats__grid">
          <StatTile icon={Trophy} label="GLOBAL RANK" value={rank == null ? '—' : `#${String(rank).padStart(2, '0')}`} note={rank == null ? 'Awaiting standings' : `of ${rankTotal} teams`} tone="gold" />
          <StatTile icon={Crosshair} label="TOTAL POINTS" value={number(points)} unit="PTS" note={sharedMock ? 'Shared mock standings' : pending ? 'Competition not started' : 'Official points earned'} />
          <StatTile icon={FileCheck2} label="CASES SOLVED" value={number(solved)} note={sharedMock ? 'Mock competition challenges' : 'Official challenges'} />
          <StatTile icon={Send} label="SUBMISSIONS" value={number(submissions)} note={sharedMock ? 'Mock competition attempts' : 'Official attempts'} />
        </div>
        <div className="mt-progress">
          <div className="mt-progress__heading">
            <div>
              <span className="mt-progress__icon" aria-hidden="true"><CheckCircle2 size={15} /></span>
              <div>
                <h3>Investigation progress</h3>
                <p>{progress.unlocked ? `${progress.solved} of ${progress.unlocked} unlocked cases solved` : 'No cases unlocked yet'}</p>
              </div>
            </div>
            <strong>{progress.percent}<small>%</small></strong>
          </div>
          <div className="mt-progress__track" role="progressbar" aria-label="Investigation progress across unlocked cases" aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`${progress.solved} of ${progress.unlocked} unlocked cases solved; ${progress.locked} locked`}>
            <span style={{ width: `${progress.percent}%` }} />
          </div>
          <div className="mt-progress__meta">
            <span><i className="is-unlocked" /> {progress.unlocked} UNLOCKED</span>
            <span><i /> {progress.locked} LOCKED</span>
            <span className="mt-progress__exclude">PRACTICE EXCLUDED</span>
          </div>
        </div>
      </div>
    </DossierPanel>
  );
}
