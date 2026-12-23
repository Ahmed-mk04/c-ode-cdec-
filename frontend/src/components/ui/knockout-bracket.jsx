// C-ODE adaptation of beui.dev/components/blocks/knockout-bracket.
import { ArrowDownRight, ArrowRight, Check, Clock3, Crown, FileText } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "../../lib/utils";
import "./knockout-bracket.css";

function Result({ match, won, lower }) {
  if (!match.winner) return <span>{match.advanceTo ? "Awaiting result" : lower ? "Playing for 3rd" : "Playing for 1st"}</span>;
  if (won && !match.advanceTo) return <strong>{lower ? "3rd place" : "1st place"}</strong>;
  if (!won && !match.dropTo) return lower ? <span>Eliminated</span> : <strong>2nd place</strong>;
  const destination = won ? match.advanceTo : match.dropTo;
  return <a href={`#${destination}`} className={won ? "kb-gold" : "kb-red"}>
    {won ? <>Qualified <ArrowRight /></> : <>First loss <ArrowDownRight /></>}
    {destination}
  </a>;
}

function TeamRow({ match, side, lower, trace }) {
  const { team, score, source, outcome } = match[side];
  const won = match.winner === side;
  const eliminated = lower && match.winner && !won;
  const arrival = outcome === "loser";
  const name = team?.name ?? (source ? `${arrival ? "Loser" : "Winner"} of ${source}` : "To be decided");
  return <div className={cn("kb-team", won && "kb-won", eliminated && "kb-out", team && trace != null && String(team.id) === String(trace) && "kb-traced")}>
    <div className="kb-team-name">
      <span>{name}</span>
      {won && <Crown size={14} aria-label="Winner" />}
      <b title={score != null ? `${score} points` : undefined}>{score ?? "—"}</b>
    </div>
    <div className="kb-route">
      {source && <a href={`#${source}`} className={arrival ? "kb-red" : "kb-source"}
        title={arrival ? `Entered after a first loss in ${source}` : `Advanced from ${source}`}>
        {arrival && <ArrowDownRight />}{arrival ? "From" : "Via"} {source}
      </a>}
      <Result match={match} won={won} lower={lower} />
    </div>
  </div>;
}

export function MatchCard({ match, lower, trace }) {
  const finished = match.status === "finished";
  return <>
    <div className="kb-meta">
      <FileText size={13} aria-hidden="true" />
      <span>Case {String(match.caseNumber).padStart(3, "0")}</span>
      <b aria-label={`Match ${match.id}`}>{match.id}</b>
      <span className={cn("kb-status", !finished && "kb-pending")}>
        {finished ? <Check size={13} /> : <Clock3 size={12} />}
        {finished ? "Completed" : "Upcoming"}
      </span>
    </div>
    <TeamRow match={match} side="home" lower={lower} trace={trace} />
    <TeamRow match={match} side="away" lower={lower} trace={trace} />
  </>;
}

// Equal-height slots center each card on its feeders. A two-to-one round
// uses the original bracket pocket; one-to-one crossovers use a single thread.
export function KnockoutBracket({ rounds, lower = false, trace, onMatchSelect }) {
  const reduce = useReducedMotion();
  return (
    <>
    <div className="kb-shortcuts" aria-label="Jump to round">
      {rounds.map(round => <a key={round.name} href={`#${round.matches[0].id}`}>{round.name}</a>)}
    </div>
    <div className="kb" role="region" tabIndex={0} aria-label={`${lower ? "Losers" : "Winners"} bracket matches`}>
      <div className="kb-board" style={{ "--columns": rounds.length }}>
        {rounds.map((round, i) => {
          const previous = rounds[i - 1]?.matches;
          const paired = previous?.length === round.matches.length * 2;
          return <section key={round.name} className="kb-round">
            <h3>{round.name}<small>{round.matches.length}</small></h3>
            <div className="kb-slots">
              {round.matches.map(match => {
                const traced = trace != null && [match.home, match.away].some(slot => slot.team && String(slot.team.id) === String(trace));
                return <div key={match.id} className={cn("kb-slot", traced && "kb-path")}>
                  {previous && <span className={cn("kb-thread", paired && "kb-pair")} aria-hidden="true" />}
                  <motion.article id={match.id} tabIndex={onMatchSelect ? 0 : -1} role={onMatchSelect ? "button" : undefined} aria-label={`Match ${match.id}, ${round.name}`}
                    onClick={onMatchSelect ? (event) => { if (!event.target.closest("a")) onMatchSelect(match); } : undefined}
                    onKeyDown={onMatchSelect ? (event) => { if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); onMatchSelect(match); } } : undefined}
                    className={cn("kb-card", !match.advanceTo && "kb-final")}
                    initial={reduce ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 260, damping: 32, mass: .9, delay: reduce ? 0 : i * .045 }}>
                    <MatchCard match={match} lower={lower} trace={trace} />
                  </motion.article>
                </div>;
              })}
            </div>
          </section>;
        })}
      </div>
    </div>
    </>
  );
}

export default KnockoutBracket;
