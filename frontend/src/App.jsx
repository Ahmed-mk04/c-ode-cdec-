import { lazy, Suspense, useEffect, useState } from 'react';
import { routes } from './routes';

import GlassReveal21st from './components/GlassLogoReveal';
import GlassRevealCOde from './components/GlassLogoRevealCOde';
import IntroAnimation from './components/IntroAnimation';

const BottomNavBar = lazy(() => import('./components/ui/bottom-nav-bar'));
const COdeNavBar = lazy(() => import('./components/COdeNavBar'));
const HeroPreview = lazy(() => import('./components/HeroPreview'));
const COdeHero = lazy(() => import('./components/COdeHero'));
const MobiusPreview = lazy(() => import('./components/MobiusPreview'));
const InvestigationDeck = lazy(() => import('./components/InvestigationDeck'));
const BracketPreview = lazy(() => import('./features/bracket/BracketPreview'));
const LeaderboardCinematicPreview = lazy(() => import('./features/leaderboard-cinematic/LeaderboardCinematicPreview'));
const LiveDisplayPreview = lazy(() => import('./features/live-display/LiveDisplayPreview'));
const BattleIntroPreview = lazy(() => import('./features/battle-intro/BattleIntroPreview'));
const BattleVictoryPreview = lazy(() => import('./features/battle-victory/BattleVictoryPreview'));
const PhaseLeaderPreview = lazy(() => import('./features/phase-leader/PhaseLeaderPreview'));
const ChampionPreview = lazy(() => import('./features/champion-reveal/ChampionPreview'));
const LoginPreview = lazy(() => import('./features/login/LoginPreview'));
const MyTeamPreview = import.meta.env.DEV
  ? lazy(() => import('./features/my-team/MyTeamPreview'))
  : null;
const WaitingRoomPreview = import.meta.env.DEV
  ? lazy(() => import('./features/waiting-room/WaitingRoomPreview'))
  : null;
const ProtocolPreview = import.meta.env.DEV
  ? lazy(() => import('./features/protocol/ProtocolPreview'))
  : null;

const currentPath = () => window.location.pathname.replace(/\/+$/, '') || '/';

export default function App() {
  const [path, setPath] = useState(currentPath);
  const isPreview = path === '/preview';
  const isCOdePreview = path === '/preview/c-ode';
  const isNavbarPreview = path === '/preview/navbar';
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    const syncPath = () => setPath(currentPath());
    window.addEventListener('popstate', syncPath);
    return () => window.removeEventListener('popstate', syncPath);
  }, []);

  function navigate(event, nextPath) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (path === nextPath) return;
    window.history.pushState(null, '', nextPath);
    setPath(nextPath);
    window.scrollTo(0, 0);
  }

  if (path === '/preview/bracket') {
    return <Suspense fallback={null}><BracketPreview /></Suspense>;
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

  if (import.meta.env.DEV && path === '/preview/my-team') {
    return <Suspense fallback={null}><MyTeamPreview /></Suspense>;
  }

  if (import.meta.env.DEV && path === '/preview/waiting-room') {
    return <Suspense fallback={null}><WaitingRoomPreview /></Suspense>;
  }

  if (import.meta.env.DEV && path === '/preview/rules') {
    return <Suspense fallback={null}><ProtocolPreview /></Suspense>;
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
          introDone && <>
            <div style={{ height: '100dvh' }}>
              <Suspense fallback={null}><COdeHero /></Suspense>
            </div>
            <Suspense fallback={null}><InvestigationDeck embedded /></Suspense>
          </>
        ) : <h1>{page?.label ?? 'Page not found'}</h1>}
      </main>
      {introDone ? (
        <Suspense fallback={null}>
          <COdeNavBar path={path} onNavigate={navigate} stickyBottom />
        </Suspense>
      ) : (
        <IntroAnimation onComplete={() => setIntroDone(true)} />
      )}
    </>
  );
}
