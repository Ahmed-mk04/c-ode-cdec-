import { useEffect, useState } from "react";
import { Maximize, Timer } from "lucide-react";
import logo from "../../assets/logos/c-ode-full-logo.svg";
import "../leaderboard-cinematic/LeaderboardCinematicPreview.css";
import "./live-display.css";

function Deadline({ endsAt }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const time = [Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60]
    .map((value) => String(value).padStart(2, "0")).join(":");
  return (
    <div className="led-clock">
      <span><Timer size="1.2em" /> Time remaining</span>
      <strong role="timer">{time}</strong>
    </div>
  );
}

function FullscreenButton() {
  const [failed, setFailed] = useState(false);
  async function enter() {
    try {
      await document.documentElement.requestFullscreen();
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }
  return (
    <button className="led-full" onClick={enter} type="button">
      <Maximize size="1.25em" /> {failed ? "Use browser fullscreen" : "Fullscreen"}
    </button>
  );
}

export default function EventDisplayShell({ title, accent, endsAt, demo, footer, children }) {
  return (
    <main className="cln-page led-display">
      <div className="cln-room" aria-hidden="true">
        <span className="cln-beam cln-beam--main" />
      </div>
      <div className="led-stage">
        <header className="led-header">
          <div className="led-brand">
            <img src={logo} alt="C-ODE" />
            <div><b>Live</b>{demo && <span>Demo mode</span>}</div>
          </div>
          <h1>{title} <em>{accent}</em></h1>
          {endsAt && <Deadline endsAt={endsAt} />}
        </header>
        {children}
        <footer className="led-footer">
          {footer}
          <FullscreenButton />
        </footer>
      </div>
    </main>
  );
}
