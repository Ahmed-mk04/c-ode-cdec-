import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowDownRight, ArrowRight, Check, Fingerprint, Route, Search, X } from "lucide-react";
import logo from "../../assets/logos/c-ode-full-logo.svg";
import { KnockoutBracket } from "../../components/ui/knockout-bracket";
import { buildDoubleElimination } from "./doubleElimination";
import { teams, snapshots } from "./previewData";
import "./BracketPreview.css";

const includesTeam = (match, trace) => trace != null &&
  [match.home, match.away].some(slot => slot.team && String(slot.team.id) === String(trace));

function Path({ rounds, lower, trace }) {
  const laneActive = rounds.some(round => round.matches.some(match => includesTeam(match, trace)));
  return <div className={`bp-path ${lower ? "bp-lower" : "bp-upper"}`}>
    <a className={`bp-lane${laneActive ? " bp-lane-active" : ""}`} href={lower ? "#losers" : "#winners"}>
      <b>{lower ? "L" : "W"}</b><span>{lower ? "Losers" : "Winners"}</span>
    </a>
    {rounds.map((round, i) => {
      const transfer = lower && round.matches.some(match => match.away.outcome === "loser");
      const active = trace != null && round.matches.some(match => includesTeam(match, trace));
      const transferActive = transfer && trace != null && round.matches.some(match =>
        [match.home, match.away].some(slot => slot.team && String(slot.team.id) === String(trace) && slot.outcome === "loser"));
      const last = i === rounds.length - 1;
      return <a key={round.name}
        className={`bp-node${last ? " bp-terminal" : ""}${active ? " bp-node-active" : ""}`}
        href={`#${round.matches[0].id}`} title={`Go to ${round.name}`}
        aria-current={active ? "step" : undefined}>
        {transfer && <span className={`bp-drop${transferActive ? " bp-drop-active" : ""}`} aria-hidden="true"><ArrowDown size={13} /></span>}
        <span>{round.name}</span>
        <small>{last ? lower ? "3rd place" : "1st & 2nd" : `${round.matches.length} matches`}</small>
      </a>;
    })}
  </div>;
}

function Overview({ draw, trace }) {
  return <section id="overview" className="bp-map" aria-label="Tournament overview">
    <div className="bp-map-heading">
      <h2><Route size={18} /> Tournament paths</h2>
      <span><ArrowDownRight size={15} /> First loss before the Winners Final</span>
    </div>
    <Path rounds={draw.upper} trace={trace} />
    <Path rounds={draw.lower} lower trace={trace} />
    <div className="bp-legend">
      <span><b>W</b> Winners Bracket</span>
      <span><b>L</b> Losers Bracket</span>
      <span><Check size={14} /> Qualified = Advanced</span>
      <span><X size={14} /> Eliminated = Two losses</span>
    </div>
  </section>;
}

function Navigation({ draw, trace, setTrace, navRef, roster }) {
  const matches = [...draw.upper, ...draw.lower].flatMap(round =>
    round.matches.filter(match => includesTeam(match, trace))
      .map(match => ({ id: match.id, round: round.name })));
  return <nav ref={navRef} className="bp-nav" aria-label="Board navigation">
    <div className="bp-links">
      <a href="#overview">Overview</a>
      <a href="#winners">Winners</a>
      <a href="#losers">Losers</a>
      <a href="#placements">Placements</a>
    </div>
    <label className="bp-trace">
      <Search size={15} />
      <select aria-label="Trace a team" value={trace ?? ""} onChange={e => setTrace(e.target.value || null)}>
        <option value="">Trace a team</option>
        {roster.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
      </select>
    </label>
    {trace != null && <div key={trace} className="bp-itinerary" aria-live="polite">
      <span className="bp-itinerary-label">Path</span>
      {matches.map((match, i) => <span key={match.id} className="bp-itinerary-step">
        {i > 0 && <ArrowRight size={12} aria-hidden="true" />}
        <a href={`#${match.id}`} title={`${match.round} · ${match.id}`}>{match.id}</a>
      </span>)}
      <button type="button" onClick={() => setTrace(null)} aria-label="Clear team trace"><X size={16} /></button>
    </div>}
  </nav>;
}

function Placements({ draw }) {
  const { winnersFinal, losersFinal } = draw;
  const sources = [winnersFinal, winnersFinal, losersFinal];
  return <section className="bp-section" id="placements">
    <h2>Final placements</h2>
    <ol className="bp-places">
      {draw.placements.map((team, i) => (
        <li key={i}>
          <a href={`#${sources[i].id}`}>
            <b>{["1st", "2nd", "3rd"][i]}</b>
            <strong>{team?.name ?? "To be decided"}</strong>
            <small>{["Winners Final winner", "Winners Final runner-up", "Losers Final winner"][i]} · {sources[i].id}</small>
          </a>
        </li>
      ))}
    </ol>
  </section>;
}

export function BracketBoard({ draw, roster, onMatchSelect }) {
  const [trace, setTrace] = useState(null);
  const [navHeight, setNavHeight] = useState(0);
  const navRef = useRef(null);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const measure = () => setNavHeight(current => {
      const next = Math.ceil(nav.getBoundingClientRect().height);
      return current === next ? current : next;
    });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    return () => observer.disconnect();
  }, []);

  return <div style={{ "--bp-nav-h": navHeight > 0 ? `${navHeight}px` : undefined }}>
      <Overview draw={draw} trace={trace} />
      <Navigation draw={draw} trace={trace} setTrace={setTrace} navRef={navRef} roster={roster} />
      <section className="bp-section" id="winners">
        <h2><b>W</b> Winners Bracket</h2>
        <p>Win to advance. A first loss before the final sends a team to the Losers Bracket. The two finalists take first and second.</p>
        <KnockoutBracket rounds={draw.upper} trace={trace} onMatchSelect={onMatchSelect} />
      </section>
      <section className="bp-section" id="losers">
        <h2><b>L</b> Losers Bracket</h2>
        <p>Every team here has lost once. <strong>A second loss eliminates the team.</strong> The Losers Final winner takes third.</p>
        <div className="bp-key">
          <span><ArrowDownRight size={15} /> From W — entering after a first loss</span>
          <span>Via L — won the previous Losers match</span>
        </div>
        <KnockoutBracket rounds={draw.lower} lower trace={trace} onMatchSelect={onMatchSelect} />
      </section>
      <Placements draw={draw} />
  </div>;
}

export default function BracketPreview() {
  const [snapshot, setSnapshot] = useState("In progress");
  const draw = useMemo(() => buildDoubleElimination(teams, snapshots[snapshot]), [snapshot]);
  return <main className="bracket-preview">
    <div className="bp-wrap">
      <header className="bp-intro">
        <div className="bp-top">
          <img src={logo} alt="C-ODE" />
          <div className="bp-switch" role="group" aria-label="Sample results">
            {Object.keys(snapshots).map(name => <button key={name} aria-pressed={snapshot === name}
              onClick={() => setSnapshot(name)}>{name}</button>)}
          </div>
        </div>
        <div className="bp-ref"><Fingerprint size={18} /> Investigation board &nbsp; / &nbsp; Sample results</div>
        <h1>Tournament <span>bracket</span></h1>
        <p>16 teams <i /> 28 case files <i /> 2 finals</p>
      </header>
      <BracketBoard draw={draw} roster={teams} />
    </div>
  </main>;
}
