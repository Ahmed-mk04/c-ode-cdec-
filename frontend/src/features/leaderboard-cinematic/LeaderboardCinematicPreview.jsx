import { useEffect, useState } from "react";
import { Clock, Eye, Fingerprint, FlaskConical, Info } from "lucide-react";
import logo from "../../assets/logos/c-ode-full-logo.svg";
import { CinematicPhaseTrack } from "../../components/ui/cinematic-phase-track";
import { CinematicScoreboard } from "../../components/ui/cinematic-scoreboard";
import { cinematicConfig, cinematicPhases, cinematicStandings } from "./previewData";
import "./LeaderboardCinematicPreview.css";

function normalizeSeconds(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.max(0, Math.floor(numeric)) : 0;
}

function splitTime(totalSeconds) {
  const safe = normalizeSeconds(totalSeconds);
  return {
    hours: String(Math.floor(safe / 3600)).padStart(2, "0"),
    minutes: String(Math.floor((safe % 3600) / 60)).padStart(2, "0"),
    seconds: String(safe % 60).padStart(2, "0"),
  };
}

const countMembers = (entries) =>
  entries.reduce((total, entry) => {
    if (Array.isArray(entry.members)) return total + entry.members.filter(Boolean).length;
    return total + (entry.members ? 1 : 0);
  }, 0);

/**
 * Isolated demo countdown. It keeps its own state so ticking never re-renders
 * the scoreboard, and it resets only when the `initialSeconds` prop changes.
 */
function CinematicCountdown({ initialSeconds = 0 }) {
  const [seconds, setSeconds] = useState(() => normalizeSeconds(initialSeconds));

  useEffect(() => {
    setSeconds(normalizeSeconds(initialSeconds));
  }, [initialSeconds]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSeconds((current) => (current > 0 ? current - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const time = splitTime(seconds);
  const readableTime = `${time.hours}:${time.minutes}:${time.seconds}`;

  return (
    <div className="cln-clock" role="timer" aria-label={`Demo time remaining: ${readableTime}`}>
      <div className="cln-clock-head">
        <span className="cln-clock-label">
          <Clock size={13} strokeWidth={2.2} aria-hidden="true" />
          Time remaining
        </span>
        <span className="cln-clock-demo">Demo timer</span>
      </div>
      <div className="cln-clock-digits" aria-hidden="true">
        <span className="cln-clock-group">
          <b>{time.hours}</b>
          <small>Hours</small>
        </span>
        <span className="cln-clock-colon">:</span>
        <span className="cln-clock-group">
          <b>{time.minutes}</b>
          <small>Minutes</small>
        </span>
        <span className="cln-clock-colon">:</span>
        <span className="cln-clock-group">
          <b>{time.seconds}</b>
          <small>Seconds</small>
        </span>
      </div>
    </div>
  );
}

export default function LeaderboardCinematicPreview({
  entries = cinematicStandings,
  phases = cinematicPhases,
  currentPhaseId = cinematicConfig.currentPhaseId,
  currentTeamId = cinematicConfig.currentTeamId,
  highSeedCount = cinematicConfig.highSeedCount,
  problemsTotal = cinematicConfig.problemsTotal,
  timerSeconds = cinematicConfig.initialTimerSeconds,
  updatedLabel = cinematicConfig.updatedLabel,
  title = "Global Ranking",
}) {
  const words = title.trim().split(/\s+/).filter(Boolean);
  const leadWords = words.slice(0, -1).join(" ");
  const accentWord = words.at(-1) ?? "Ranking";
  const teamCount = entries.length;
  const participants = countMembers(entries);

  const activeIndex = phases.findIndex(
    (phase) => phase.id === currentPhaseId || phase.status === "current"
  );
  const phaseStep = activeIndex >= 0 ? activeIndex + 1 : 0;
  const phaseTotal = phases.length;

  return (
    <main className="cln-page">
      <div className="cln-room" aria-hidden="true">
        <span className="cln-beam cln-beam--main" />
        <span className="cln-beam cln-beam--left" />
        <span className="cln-beam cln-beam--right" />
      </div>

      <div className="cln-stage">
        <header className="cln-masthead">
          <img
            className="cln-logo"
            src={logo}
            alt="C-ODE"
            width="600"
            height="180"
            decoding="async"
          />
          <span className="cln-preview-chip">
            <Eye size={14} strokeWidth={2.1} aria-hidden="true" />
            Preview data
            <b>Demo</b>
          </span>
        </header>

        <div className="cln-frame">
          <section className="cln-console" aria-labelledby="cln-title">
            <span className="cln-corners" aria-hidden="true" />

            <header className="cln-head">
              <p className="cln-kicker">
                <Fingerprint size={13} strokeWidth={2.1} aria-hidden="true" />
                <span>Preliminary Phase</span>
                <i aria-hidden="true" />
                <span>Global Leaderboard</span>
              </p>
              <h1 id="cln-title" className="cln-title">
                {leadWords && <span className="cln-title-lead">{leadWords} </span>}
                <span className="cln-title-accent">{accentWord}</span>
              </h1>
              <div className="cln-head-rule" aria-hidden="true">
                <span />
                <i />
                <span />
              </div>
              <p className="cln-deck">
                <span>
                  <b>{teamCount}</b> teams
                </span>
                <i aria-hidden="true" />
                <span>
                  <b>{participants}</b> investigators
                </span>
                <i aria-hidden="true" />
                <span className="cln-deck-advance">All {teamCount} teams advance to knockout</span>
              </p>
            </header>

            <div className="cln-command">
              <div className="cln-phases">
                <div className="cln-rail-head">
                  <span>Competition phases</span>
                  {phaseStep > 0 && (
                    <span>
                      Phase {String(phaseStep).padStart(2, "0")} / {String(phaseTotal).padStart(2, "0")}
                    </span>
                  )}
                </div>
                <CinematicPhaseTrack phases={phases} currentPhaseId={currentPhaseId} />
              </div>

              <CinematicCountdown key={timerSeconds} initialSeconds={timerSeconds} />
            </div>

            <CinematicScoreboard
              entries={entries}
              title="Global Ranking standings"
              currentTeamId={currentTeamId}
              highSeedCount={highSeedCount}
              problemsTotal={problemsTotal}
            />

            <footer className="cln-console-foot">
              <p>
                <FlaskConical size={13} strokeWidth={2.1} aria-hidden="true" />
                Demo standings — preview data only
              </p>
              {updatedLabel && <span>{updatedLabel}</span>}
            </footer>
          </section>
        </div>

        <footer className="cln-page-foot">
          <p>
            <Info size={13} strokeWidth={2.1} aria-hidden="true" />
            Preview only — all teams, investigators, ranks, scores and timers are
            fictional demonstration data.
          </p>
          <span>No live feed · no backend connected</span>
        </footer>
      </div>
    </main>
  );
}
