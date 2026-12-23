import { useCallback, useEffect, useRef, useState } from 'react';
import logo from '../../assets/logos/c-ode-full-logo.svg';
import PhaseLeaderReveal from '../../components/phase-leader/PhaseLeaderReveal';
import ChampionReveal from '../../components/champion-reveal/ChampionReveal';
import EventDisplayShell from '../live-display/EventDisplayShell';
import { Standings } from '../live-display/LiveDisplayPreview';
import { competitionAdapter, teamsAdapter, tournamentAdapter } from '../admin/sharedMock';
import { CEREMONY_STEPS, moveCeremony } from './ceremony';
import { teams as demoTeams, snapshots } from '../bracket/previewData';
import { buildDoubleElimination } from '../bracket/doubleElimination';
import { demoEnabled, loginDestination, loginRedirect } from './projectorRoutes';
import './projector.css';

const links = [
  ['/projector/live-ranking', 'Live Ranking'],
  ['/projector/phase-one-leader', 'Phase One Leader'],
  ['/projector/championship', 'Championship Ceremony'],
];
const sessionKey = 'code-projector-mock-session';
const signedIn = () => { try { return sessionStorage.getItem(sessionKey) === 'PROJECTOR'; } catch { return false; } };
const go = (path) => { window.history.pushState(null, '', path); window.dispatchEvent(new PopStateEvent('popstate')); };

function Login() {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);
  return <main className="projector-login"><form onSubmit={(event) => {
    event.preventDefault();
    if (name.trim().toUpperCase() !== 'PROJECTOR' || password !== 'PROJECTOR-DEMO') { setError(true); return; }
    try { sessionStorage.setItem(sessionKey, 'PROJECTOR'); go(loginDestination(window.location.search, import.meta.env.DEV)); } catch { setError(true); }
  }}>
    <img src={logo} alt="C-ODE" /><p>LOCAL PRESENTATION // MOCK ACCESS</p><h1>PROJECTOR LOGIN</h1>
    <label>Account<input value={name} onChange={(event) => setName(event.target.value)} autoComplete="username" required /></label>
    <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required /></label>
    {error && <p role="alert">Mock credentials not recognized, or session storage is unavailable.</p>}
    <button type="submit">Enter projector workspace</button>
    <small>Demo only: PROJECTOR / PROJECTOR-DEMO. Not real authentication.</small>
  </form></main>;
}

function Ceremony({ placements }) {
  const [index, setIndex] = useState(0);
  const [token, setToken] = useState(0);
  const [ready, setReady] = useState(false);
  const current = useRef({ index: 0, ready: false });
  const audio = useRef(null);
  const register = useCallback((controller) => { audio.current = controller; }, []);
  const onReady = useCallback((stage) => {
    if (stage !== CEREMONY_STEPS[current.current.index]) return;
    current.current.ready = true;
    setReady(true);
  }, []);
  useEffect(() => {
    const onKey = (event) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      if (!event.repeat) audio.current?.unlock();
      const next = moveCeremony(current.current.index, event.key, current.current.ready, event.repeat);
      if (next === current.current.index) return;
      current.current = { index: next, ready: false };
      setReady(false); setIndex(next); setToken((value) => value + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return <><ChampionReveal first={placements[0]} second={placements[1]} third={placements[2]} stage={CEREMONY_STEPS[index]} replayToken={token} onStageReady={onReady} onAudioController={register} />
    <div className="projector-hint" role="status">← Previous · Next → &nbsp; // &nbsp; {ready ? 'HOLDING' : 'REVEAL IN PROGRESS'} · {index + 1}/{CEREMONY_STEPS.length}</div></>;
}

export default function ProjectorApp({ path, navigate }) {
  const [revision, setRevision] = useState(0);
  useEffect(() => competitionAdapter.subscribe(() => setRevision((value) => value + 1)), []);
  useEffect(() => {
    if (path !== '/projector/login' && !signedIn()) {
      go(loginRedirect(path, demoEnabled(window.location.search, import.meta.env.DEV)));
    }
  }, [path]);
  void revision;
  if (path === '/projector/login') return <Login />;
  if (!signedIn()) return null;
  const state = competitionAdapter.snapshot();
  const roster = teamsAdapter.list();
  const entries = state.teams.filter((team) => team.active).sort((a, b) => b.points - a.points).map((team, index) => ({ ...roster.find((item) => item.id === team.id), ...team, rank: index + 1 }));
  const confirmed = state.confirmedPhaseOneRankings?.find((entry) => entry.rank === 1);
  const demo = demoEnabled(window.location.search, import.meta.env.DEV);
  const demoLeader = { name: 'Cipher Works', emblem: '/images/phase-leader/cipher-works.svg', members: ['Maya Chen', 'Arjun Patel'], points: 9840, solved: 12 };
  const leader = demo ? demoLeader : confirmed && { ...roster.find((team) => team.id === confirmed.teamId), ...confirmed };
  // Only the shared tournament is a source of confirmed competition placements.
  const placements = demo ? buildDoubleElimination(demoTeams, snapshots.Completed).placements : tournamentAdapter.snapshot().bracket?.placements || [];
  const hasPlacements = placements.length >= 3 && placements.slice(0, 3).every(Boolean);
  return <div className="projector-shell">
    <nav className="projector-nav" aria-label="Projector pages"><img src={logo} alt="C-ODE" />{demo && <span>ISOLATED DEMO</span>}{links.map(([href, label]) => <a href={demo ? `${href}?demo=1` : href} key={href} aria-current={path === href ? 'page' : undefined} onClick={(event) => { if (demo && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) { event.preventDefault(); go(`${href}?demo=1`); } else if (!demo) navigate(event, href); }}>{label}</a>)}</nav>
    <div className="projector-stage">
      {path === links[0][0] && <EventDisplayShell title="Global" accent="Ranking" demo footer={<span>{entries.length} teams · browser-local mock standings</span>}><Standings entries={entries} gain={null} /></EventDisplayShell>}
      {path === links[1][0] && (leader?.name ? <PhaseLeaderReveal teamName={leader.name} teamLogo={leader.emblem} members={leader.members} rank={1} points={leader.points} solved={leader.solved} totalChallenges={12} soundEnabled={false} /> : <Waiting text="Waiting for confirmed Phase One rankings." />)}
      {path === links[2][0] && (hasPlacements ? <Ceremony placements={placements.slice(0, 3).map((team) => ({ ...team, logo: team.emblem || team.logo }))} /> : <Waiting text="Waiting for confirmed final placements." />)}
    </div>
  </div>;
}

function Waiting({ text }) {
  return <div className="projector-wait"><img src={logo} alt="C-ODE" /><p>PROJECTOR // LOCAL PRESENTATION</p><h1>{text}</h1><span>Competition results are not yet confirmed.</span></div>;
}
