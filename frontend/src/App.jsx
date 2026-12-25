import { lazy, Suspense, useEffect, useState } from 'react';
import { routes } from './routes';

import GlassReveal21st from './components/GlassLogoReveal';
import GlassRevealCOde from './components/GlassLogoRevealCOde';
import IntroAnimation from './components/IntroAnimation';
import HomeSections from './components/HomeSections';
import RulesOriginGate from './features/protocol/RulesOriginGate';
import { isMockRulesAdmin } from './features/protocol/rulesRole';
import ParticipantMusic from './features/music/ParticipantMusic.jsx';
import TeamVSIntro from './features/waiting-room/TeamVSIntro.jsx';
import TeamMatchResult from './features/waiting-room/TeamMatchResult.jsx';
import { AVAILABLE, LIVE } from './live/mode.js';
import { openHome } from './live/client.js';

const BottomNavBar = lazy(() => import('./components/ui/bottom-nav-bar'));
const COdeNavBar = lazy(() => import('./components/COdeNavBar'));
const HeroPreview = lazy(() => import('./components/HeroPreview'));
const COdeHero = lazy(() => import('./components/COdeHero'));
const MobiusPreview = lazy(() => import('./components/MobiusPreview'));
const InvestigationDeck = lazy(() => import('./components/InvestigationDeck'));
const BracketPreview = lazy(() => import('./features/bracket/BracketPreview'));
const LeaderboardPreview = lazy(() => import('./features/leaderboard/LeaderboardPreview'));
const LeaderboardCOdePreview = lazy(() => import('./features/leaderboard-c-ode/LeaderboardCOdePreview'));
const LeaderboardCinematicPreview = lazy(() => import('./features/leaderboard-cinematic/LeaderboardCinematicPreview'));
const LiveDisplayPreview = lazy(() => import('./features/live-display/LiveDisplayPreview'));
const ArenaPreview = lazy(() => import('./features/arena-layout/ArenaPreview'));
const ArenaEditor = lazy(() => import('./features/arena-editor/ArenaEditor'));
const BattleIntroPreview = lazy(() => import('./features/battle-intro/BattleIntroPreview'));
const BattleVictoryPreview = lazy(() => import('./features/battle-victory/BattleVictoryPreview'));
const PhaseLeaderPreview = lazy(() => import('./features/phase-leader/PhaseLeaderPreview'));
const ChampionPreview = lazy(() => import('./features/champion-reveal/ChampionPreview'));
const LoginPreview = lazy(() => import('./features/login/LoginPreview'));
const ProjectorApp = lazy(() => import('./features/projector/ProjectorApp'));
const MyTeamPreview = import.meta.env.DEV
  ? lazy(() => import('./features/my-team/MyTeamPreview'))
  : null;
const SharedMyTeam = AVAILABLE
  ? lazy(() => import('./features/my-team/SharedMyTeam'))
  : null;
const WaitingRoomPreview = import.meta.env.DEV
  ? lazy(() => import('./features/waiting-room/WaitingRoomPreview'))
  : null;
const SharedWaitingRoom = AVAILABLE
  ? lazy(() => import('./features/waiting-room/SharedWaitingRoom'))
  : null;
const UnifiedAdminSettings = AVAILABLE
  ? lazy(() => import('./features/admin/UnifiedAdminSettings'))
  : null;
const PublicRules = lazy(() => import('./features/protocol/PublicRules'));
const SharedLeaderboard = lazy(() => import('./features/leaderboard-c-ode/SharedLeaderboard'));
const SharedBracket = lazy(() => import('./features/bracket/SharedBracket'));
const SharedArena = lazy(() => import('./features/arena-editor/SharedArena'));

const currentPath = () => window.location.pathname.replace(/\/+$/, '') || '/';
const teamIntroKey = 'code-team-logo-intro-v1';
const hasPlayedTeamIntro = () => {
  try { return sessionStorage.getItem(teamIntroKey) === 'played'; } catch { return false; }
};
const markTeamIntroPlayed = () => {
  try { sessionStorage.setItem(teamIntroKey, 'played'); } catch { /* unavailable storage */ }
};

function AppRoutes() {
  const [path, setPath] = useState(currentPath);
  const isPreview = path === '/preview';
  const isCOdePreview = path === '/preview/c-ode';
  const isNavbarPreview = path === '/preview/navbar';
  const [introDone, setIntroDone] = useState(hasPlayedTeamIntro);
  const admin = AVAILABLE && isMockRulesAdmin(window.location.search, true);


  useEffect(() => {
    const syncPath = () => setPath(currentPath());
    window.addEventListener('popstate', syncPath);
    return () => window.removeEventListener('popstate', syncPath);
  }, []);

  function navigate(event, nextPath) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const target = new URL(nextPath, window.location.origin);
    if (path === target.pathname) return;
    const currentQuery = new URLSearchParams(window.location.search);
    const targetQuery = new URLSearchParams(target.search);
    if (currentQuery.get('team') && !targetQuery.has('team')) {
      targetQuery.set('team', currentQuery.get('team'));
      target.search = targetQuery.toString();
    }
    window.history.pushState(null, '', `${target.pathname}${target.search}${target.hash}`);
    setPath(currentPath());
    window.dispatchEvent(new Event('code-route-change'));
    window.scrollTo(0, 0);
  }

  useEffect(() => {
    if (!admin || (path !== '/' && path !== '/team')) return;
    const next = '/settings?role=admin';
    window.history.replaceState(null, '', next);
    setPath('/settings');
  }, [admin, path]);

  if (path === '/preview/bracket') {
    return <Suspense fallback={null}><BracketPreview /></Suspense>;
  }

  if (path === '/preview/leaderboard') {
    return <Suspense fallback={null}><LeaderboardPreview /></Suspense>;
  }

  if (path === '/preview/leaderboard-c-ode') {
    return <Suspense fallback={null}><LeaderboardCOdePreview /></Suspense>;
  }

  if (path === '/preview/arena-editor') {
    return <Suspense fallback={null}><ArenaEditor /></Suspense>;
  }

  if (path === '/preview/arena-layout') {
    return <Suspense fallback={null}><ArenaPreview /></Suspense>;
  }

  if (path === '/preview/live-display') {
    return <Suspense fallback={null}><LiveDisplayPreview /></Suspense>;
  }

  if (path === '/preview/leaderboard-cinematic') {
    return <Suspense fallback={null}><LeaderboardCinematicPreview /></Suspense>;
  }

  if (path === '/preview/battle-intro') {
    return <Suspense fallback={null}><BattleIntroPreview /></Suspense>;
  }

  if (path === '/preview/battle-victory') {
    return <Suspense fallback={null}><BattleVictoryPreview /></Suspense>;
  }

  if (path === '/preview/phase-leader') {
    return <Suspense fallback={null}><PhaseLeaderPreview /></Suspense>;
  }

  if (path === '/preview/champion') {
    return <Suspense fallback={null}><ChampionPreview /></Suspense>;
  }

  if (path === '/preview/login') {
    return <Suspense fallback={null}><LoginPreview /></Suspense>;
  }

  if (LIVE && path === '/login') {
    return <Suspense fallback={null}><LoginPreview onAuthenticated={openHome} /></Suspense>;
  }

  if (['/projector/login', '/projector/live-ranking', '/projector/phase-one-leader', '/projector/championship'].includes(path)) {
    return <Suspense fallback={null}><ProjectorApp path={path} navigate={navigate} /></Suspense>;
  }

  if (import.meta.env.DEV && path === '/preview/my-team') {
    return <Suspense fallback={null}><MyTeamPreview /></Suspense>;
  }

  if (import.meta.env.DEV && path === '/preview/waiting-room') {
    return <Suspense fallback={null}><WaitingRoomPreview /></Suspense>;
  }

  if (path === '/arena') return <><Suspense fallback={null}><SharedArena /></Suspense><Suspense fallback={null}><COdeNavBar path="/arena" onNavigate={navigate} stickyBottom /></Suspense></>;
  if (path === '/waiting-room') {
    return <>
      {AVAILABLE ? <Suspense fallback={null}><SharedWaitingRoom /></Suspense> : <main>Waiting Room unavailable.</main>}
      <Suspense fallback={null}><COdeNavBar path={path} onNavigate={navigate} stickyBottom /></Suspense>
    </>;
  }
  if (path === '/brackets') return <><Suspense fallback={null}><SharedBracket /></Suspense><Suspense fallback={null}><COdeNavBar path="/brackets" onNavigate={navigate} stickyBottom /></Suspense></>;
  if (path === '/leaderboard') return <><Suspense fallback={null}><SharedLeaderboard /></Suspense><Suspense fallback={null}><COdeNavBar path="/leaderboard" onNavigate={navigate} stickyBottom /></Suspense></>;
  if (path === '/settings') return <>
    {AVAILABLE ? <Suspense fallback={null}><UnifiedAdminSettings /></Suspense> : <main>Administrative settings unavailable.</main>}
    <Suspense fallback={null}><COdeNavBar path="/settings" onNavigate={navigate} stickyBottom /></Suspense>
  </>;
  if (path === '/team') return <>
    {admin
      ? <main>My Team is available only to contestant teams.</main>
      : AVAILABLE
        ? <Suspense fallback={null}><SharedMyTeam /></Suspense>
        : <main>My Team unavailable until an authorized service is connected.</main>}
    <Suspense fallback={null}><COdeNavBar path="/team" onNavigate={navigate} stickyBottom /></Suspense>
  </>;

  if (path === '/rules' || (import.meta.env.DEV && path === '/preview/rules')) {
    return <>
      <RulesOriginGate>
        <Suspense fallback={null}><PublicRules /></Suspense>
        <Suspense fallback={null}><COdeNavBar path="/rules" onNavigate={navigate} stickyBottom /></Suspense>
      </RulesOriginGate>
    </>;
  }

  if (path === '/preview/mobius' || path === '/preview/mobius-c-ode') {
    return (
      <Suspense fallback={null}>
        <div style={{ position: 'absolute', inset: 0 }}>
          {path === '/preview/mobius-c-ode' ? <InvestigationDeck /> : <MobiusPreview />}
        </div>
      </Suspense>
    );
  }

  if (path === '/preview/hero' || path === '/preview/hero-c-ode') {
    return (
      <Suspense fallback={null}>
        {path === '/preview/hero' ? <HeroPreview /> : (
          <div className="code-hero-preview">
            <COdeHero />
          </div>
        )}
      </Suspense>
    );
  }

  // Isolated preview of the original component (dedicated URL: /preview).
  // Renders only the original GlassReveal21st with its default logo and colors.
  if (isPreview) {
    return (
      <div
        data-testid="preview"
        style={{
          position: 'fixed',
          inset: 0,
          background: '#e9e9eb',
          height: '100vh',
          width: '100vw',
          margin: 0,
        }}
      >
        <GlassReveal21st className="preview-glass" />
      </div>
    );
  }

  // Isolated preview of the customized C-ODE version (dedicated URL: /preview/c-ode).
  // Same glass reveal engine/shaders/timing, with the C-ODE yellow symbol on #061B24.
  if (isCOdePreview) {
    return (
      <div
        data-testid="preview-c-ode"
        style={{
          position: 'fixed',
          inset: 0,
          background: '#061B24',
          height: '100vh',
          width: '100vw',
          margin: 0,
        }}
      >
        <GlassRevealCOde className="preview-glass" />
      </div>
    );
  }

  const isCOdeNavbarPreview = path === '/preview/navbar/c-ode';
  if (isNavbarPreview || isCOdeNavbarPreview) {
    return (
      <div
        data-testid={isCOdeNavbarPreview ? 'preview-navbar-c-ode' : 'preview-navbar'}
        style={{
          position: 'fixed',
          inset: 0,
          background: isCOdeNavbarPreview ? '#061B24' : '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Suspense fallback={null}>
          {isCOdeNavbarPreview ? <COdeNavBar /> : <BottomNavBar />}
        </Suspense>
      </div>
    );
  }

  const page = routes.find(route => route.path === path);
  const isHome = path === '/';
  return (
    <>
      <main
        data-testid="app"
        inert={!introDone}
        aria-hidden={introDone ? undefined : true}
        aria-live="polite"
        className={isHome ? 'home-page' : undefined}
        style={isHome
          ? { position: 'absolute', inset: '0 0 auto', minHeight: '100dvh', background: '#061B24' }
          : { paddingBottom: 'calc(84px + env(safe-area-inset-bottom, 0px))' }}
      >
        {isHome ? (
          introDone && (
            <HomeSections
              hero={<Suspense fallback={null}><COdeHero alwaysAnimate globalDrag buttonHref="/arena" buttonOnClick={(event) => navigate(event, "/arena")} /></Suspense>}
              deck={<Suspense fallback={null}><InvestigationDeck embedded /></Suspense>}
            />
          )
        ) : <h1>{page?.label ?? 'Page not found'}</h1>}
      </main>
      {introDone ? (
        <Suspense fallback={null}>
          <COdeNavBar path={path} onNavigate={navigate} stickyBottom />
        </Suspense>
      ) : (
        <IntroAnimation onComplete={() => { markTeamIntroPlayed(); setIntroDone(true); }} />
      )}
    </>
  );
}

export default function App() {
  const [location, setLocation] = useState(() => window.location.pathname + window.location.search);
  const [vsActive, setVSActive] = useState(false);
  const [resultActive, setResultActive] = useState(false);
  useEffect(() => {
    const sync = () => setLocation(window.location.pathname + window.location.search);
    window.addEventListener('popstate', sync);
    window.addEventListener('code-route-change', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('code-route-change', sync);
    };
  }, []);
  const url = new URL(location, window.location.origin);
  const teamId = url.searchParams.get('team');
  const teamRoute = ['/', '/arena', '/waiting-room', '/brackets', '/leaderboard', '/rules', '/team'].includes(url.pathname);
  const participant = Boolean(teamId && teamRoute && !isMockRulesAdmin(url.search, import.meta.env.DEV));
  return <>
    {participant && <ParticipantMusic teamId={teamId} cinematicPaused={vsActive || resultActive} />}
    {participant && AVAILABLE && <TeamVSIntro teamId={teamId} onActiveChange={setVSActive} />}
    {participant && AVAILABLE && <TeamMatchResult teamId={teamId} onActiveChange={setResultActive} />}
    <AppRoutes />
  </>;
}
