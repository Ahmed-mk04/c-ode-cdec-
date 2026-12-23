import { ArrowRight, Award, Clock3, Swords, Trophy } from 'lucide-react';
import TeamEmblem from './TeamEmblem';
import DossierPanel from './DossierPanel';
import StatusPill from './StatusPill';

function MatchCard({ match }) {
  const won = match.result === 'won';
  return (
    <li className="mt-match">
      <span className={`mt-match__result ${won ? 'is-won' : 'is-lost'}`}>{won ? 'W' : 'L'}</span>
      <div className="mt-match__copy">
        <small>{match.round}</small>
        <strong>vs {match.opponent?.name || 'Opponent pending'}</strong>
        <span>{match.note}</span>
      </div>
      <div className="mt-match__score"><strong>{match.score || '—'}</strong><span>{won ? 'WON' : 'LOST'}</span></div>
    </li>
  );
}

export default function TournamentRecord({ tournament }) {
  return (
    <DossierPanel icon={Swords} kicker="KNOCKOUT STAGE" title="Tournament record" className="mt-tournament" aside={<span className="mt-section-tag">SEED <b>{tournament.seedLabel}</b></span>}>
      <div className="mt-tournament__body">
        {!tournament.hasBracket ? (
          <div className="mt-empty mt-empty--tournament">
            <Trophy size={22} aria-hidden="true" />
            <strong>{tournament.emptyTitle}</strong>
            <p>{tournament.emptyText}</p>
          </div>
        ) : (
          <>
            <div className="mt-fixture">
              <div className="mt-fixture__top"><span>CURRENT ROUND // {tournament.currentRound}</span><StatusPill tone={tournament.matchTone}>{tournament.matchStatusLabel}</StatusPill></div>
              <div className="mt-fixture__opponent">
                {tournament.opponent ? <TeamEmblem team={tournament.opponent} decorative size={44} className="mt-fixture__emblem" /> : <span className="mt-fixture__placeholder"><Clock3 size={20} /></span>}
                <div><small>OPPONENT</small><strong>{tournament.opponent?.name || tournament.opponentFallback || 'Awaiting opponent'}</strong><span>{tournament.scheduleLabel}</span></div>
              </div>
              <p>{tournament.matchNote}</p>
              {tournament.nextLabel && <span className="mt-fixture__next"><ArrowRight size={13} aria-hidden="true" />{tournament.nextLabel}</span>}
            </div>
            {tournament.finalPlacement && <div className={`mt-placement mt-placement--${tournament.finalTone}`}><Award size={16} aria-hidden="true" /><span>FINAL PLACEMENT</span><strong>{tournament.finalPlacement}</strong></div>}
            <div className="mt-record-head"><h3>Previous matches</h3><span>{tournament.matches.length} {tournament.matches.length === 1 ? 'RESULT' : 'RESULTS'}</span></div>
            {tournament.matches.length ? <ul className="mt-matches">{tournament.matches.map((match) => <MatchCard key={match.id} match={match} />)}</ul> : <p className="mt-record-empty">No completed matches yet.</p>}
          </>
        )}
      </div>
    </DossierPanel>
  );
}
