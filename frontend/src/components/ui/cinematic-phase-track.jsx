import { ArrowRight } from "lucide-react";
import { cn } from "../../lib/utils";
import "./cinematic-phase-track.css";

const STATE_LABELS = {
  complete: "Complete",
  current: "Current",
  upcoming: "Upcoming",
};

function resolveStatus(phase, index, activeId, activeIndex) {
  if (phase.id === activeId) return "current";
  if (phase.status) return phase.status;
  if (activeIndex >= 0) return index < activeIndex ? "complete" : "upcoming";
  return "upcoming";
}

/**
 * Compact horizontal phase rail for the cinematic leaderboard.
 * Pass `phases` and `currentPhaseId` from a live source to advance the rail
 * without editing this component.
 */
export function CinematicPhaseTrack({ phases = [], currentPhaseId, className }) {
  const explicitIndex = phases.findIndex((phase) => phase.id === currentPhaseId);
  const fallbackIndex = phases.findIndex((phase) => phase.status === "current");
  const activeIndex = explicitIndex >= 0 ? explicitIndex : fallbackIndex;
  const activeId = activeIndex >= 0 ? phases[activeIndex].id : undefined;

  return (
    <ol className={cn("cpt-list", className)} aria-label="Competition phases">
      {phases.map((phase, index) => {
        const status = resolveStatus(phase, index, activeId, activeIndex);
        return (
          <li
            key={phase.id}
            className={cn("cpt-item", `cpt-item--${status}`)}
            aria-current={status === "current" ? "step" : undefined}
          >
            <span className="cpt-index" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="cpt-copy">
              <span className="cpt-label">{phase.label}</span>
              <span className="cpt-state">
                {status === "complete" && (
                  <svg viewBox="0 0 10 10" width="9" height="9" aria-hidden="true">
                    <path
                      d="M1.5 5.2 4 7.6 8.6 2.4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
                {status === "current" && <span className="cpt-pulse" aria-hidden="true" />}
                {status === "upcoming" && <ArrowRight size={9} strokeWidth={2.4} aria-hidden="true" />}
                {STATE_LABELS[status] ?? status}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export default CinematicPhaseTrack;
