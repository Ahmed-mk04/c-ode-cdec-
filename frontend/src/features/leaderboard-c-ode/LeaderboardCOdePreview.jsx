import { useEffect, useState } from "react";
import {
  Activity,
  Clock,
  Eye,
  Fingerprint,
  FlaskConical,
  Info,
  ShieldCheck,
  Users,
} from "lucide-react";
import logo from "../../assets/logos/c-ode-full-logo.svg";
import { COdeLeaderboard } from "../../components/ui/code-leaderboard";
import { CompetitionPhases } from "../../components/ui/competition-phases";
import { demoConfig, demoPhases, demoStandings } from "./previewData";
import "./LeaderboardCOdePreview.css";

function formatTimer(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
}

function DemoTimer({ initialSeconds }) {
  const [seconds, setSeconds] = useState(() =>
    Math.max(0, Math.floor(Number(initialSeconds) || 0))
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSeconds((current) => (current > 0 ? current - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <span data-testid="demo-timer" aria-label="Demo countdown remaining">
      {formatTimer(seconds)}
    </span>
  );
}

function LiveTimer({ read }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => tick((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const clock = read();
  return <span aria-label="Countdown remaining">{clock ? formatTimer(Math.ceil(clock.remainingMs / 1000)) : "--:--:--"}</span>;
}

export default function LeaderboardCOdePreview({
  entries = demoStandings,
  phases = demoPhases,
  currentPhaseId = demoConfig.currentPhaseId,
  currentTeamId = demoConfig.currentTeamId,
  stats = demoConfig.stats,
  timerSeconds = demoConfig.initialTimerSeconds,
  updatedLabel = demoConfig.updatedLabel,
  onEditPoints,
  onHistory,
  shared = false,
  live = null,
}) {
  const registeredTeams = stats?.registeredTeams ?? entries.length;
  const participants =
    stats?.participants ??
    entries.reduce((total, entry) => {
      if (Array.isArray(entry.members)) return total + entry.members.length;
      return total + (entry.members ? 1 : 0);
    }, 0);

  return (
    <main className="clp-page">
      <div className="clp-wrap">
        <header className="clp-hero">
          <div className="clp-topbar">
            <img className="clp-logo" src={logo} alt="C-ODE" />
            <span className="clp-preview-chip">
              <Eye size={14} aria-hidden="true" />
              {live ? 'Official data' : 'Preview data'}
              <b>{live ? 'Live' : 'Demo'}</b>
            </span>
          </div>
          <div className="clp-ref">
            <Fingerprint size={18} aria-hidden="true" />
            <span>Preliminary phase</span>
            <i aria-hidden="true">/</i>
            <span>Global ranking</span>
          </div>
          <h1>
            Global <span>Ranking</span>
          </h1>
          <p>
            <span>{registeredTeams} teams</span>
            <span>{participants} participants</span>
            {!shared && <span>All {registeredTeams} teams advance to knockout</span>}
          </p>
        </header>

        <section className="clp-status" aria-labelledby="competition-status-title">
          <div className="clp-status-head">
            <div className="clp-status-title">
              <Activity size={18} aria-hidden="true" />
              <h2 id="competition-status-title">Competition status</h2>
            </div>
            <span className="clp-sim-tag">
              <FlaskConical size={12} aria-hidden="true" />
              {live ? 'Live competition' : 'Demo simulation'}
            </span>
          </div>

          <CompetitionPhases phases={phases} currentPhaseId={currentPhaseId} />

          <div className="clp-metrics">
            <div className="clp-metric">
              <span className="clp-metric-icon" aria-hidden="true">
                <ShieldCheck size={17} />
              </span>
              <div>
                <p className="clp-metric-label">Registered teams</p>
                <p className="clp-metric-value">{registeredTeams}</p>
                <p className="clp-metric-note">All slots confirmed</p>
              </div>
            </div>

            <div className="clp-metric">
              <span className="clp-metric-icon" aria-hidden="true">
                <Users size={17} />
              </span>
              <div>
                <p className="clp-metric-label">Participants</p>
                <p className="clp-metric-value">{participants}</p>
                <p className="clp-metric-note">Two per team</p>
              </div>
            </div>

            <div className="clp-metric clp-metric--timer">
              <span className="clp-metric-icon" aria-hidden="true">
                <Clock size={17} />
              </span>
              <div>
                <p className="clp-metric-label">{live ? 'Time remaining' : 'Demo timer'}</p>
                <p className="clp-metric-value clp-timer-value">
                  {live ? <LiveTimer read={live.clock} /> : <DemoTimer key={timerSeconds} initialSeconds={timerSeconds} />}
                </p>
                <p className="clp-metric-note">{live ? live.phaseLabel : 'Resets on reload'}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="clp-board" aria-label="Preliminary competition leaderboard">
          <COdeLeaderboard
            entries={entries}
            maxEntries={shared ? entries.length : 16}
            eyebrow="Leaderboard"
            title="Preliminary standings"
            currentTeamId={currentTeamId}
            highSeedCount={demoConfig.highSeedCount}
            problemsTotal={live ? live.problemsTotal : demoConfig.problemsTotal}
            demoLabel={live ? null : "Demo standings"}
            updatedLabel={updatedLabel}
            onEditPoints={onEditPoints}
            onHistory={onHistory}
          />
        </section>

        <footer className="clp-footer">
          <p>
            <Info size={14} aria-hidden="true" />
             {live ? "Provisional ties share a rank; the confirmed Phase One order includes the official draw." : shared ? "Development mock standings — provisional ties share a rank; the confirmed Phase One order includes the official draw." : "Preview only — all teams, members, ranks, scores, phases and timers are fictional demonstration data."}
          </p>
          <span>{live ? 'Live feed · official server' : 'No live feed · no backend connected'}</span>
        </footer>
      </div>
    </main>
  );
}
