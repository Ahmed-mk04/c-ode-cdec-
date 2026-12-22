import { Check } from "lucide-react";
import { cn } from "../../lib/utils";
import "./competition-phases.css";

const STATE_LABELS = {
  complete: "Complete",
  current: "Current phase",
  upcoming: "Upcoming",
};

function resolveStatus(phase, index, activeId, activeIndex) {
  if (phase.id === activeId) return "current";
  if (phase.status) return phase.status;
  if (activeIndex >= 0) return index < activeIndex ? "complete" : "upcoming";
  return "upcoming";
}

/**
 * Reusable five-step competition phase tracker.
 * Statuses come from props so a future live feed can update them without
 * changing this component.
 */
export function CompetitionPhases({ phases = [], currentPhaseId, className }) {
  const explicitIndex = phases.findIndex((phase) => phase.id === currentPhaseId);
  const fallbackIndex = phases.findIndex((phase) => phase.status === "current");
  const activeIndex = explicitIndex >= 0 ? explicitIndex : fallbackIndex;
  const activeId = activeIndex >= 0 ? phases[activeIndex].id : undefined;

  return (
    <ol className={cn("cph-list", className)} aria-label="Competition phases">
      {phases.map((phase, index) => {
        const status = resolveStatus(phase, index, activeId, activeIndex);
        return (
          <li
            key={phase.id}
            className={cn("cph-item", `cph-item--${status}`)}
            aria-current={status === "current" ? "step" : undefined}
          >
            <div className="cph-card">
              <span className="cph-number" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="cph-copy">
                <span className="cph-label">{phase.label}</span>
                {phase.detail && <span className="cph-detail">{phase.detail}</span>}
                <span className="cph-state">
                  {status === "complete" ? (
                    <Check size={11} strokeWidth={2.8} aria-hidden="true" />
                  ) : (
                    <span className="cph-dot" aria-hidden="true" />
                  )}
                  {STATE_LABELS[status] ?? status}
                </span>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default CompetitionPhases;
