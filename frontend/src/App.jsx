import { lazy, Suspense, useEffect, useState } from 'react';
import { routes } from './routes';

import GlassReveal21st from './components/GlassLogoReveal';
import GlassRevealCOde from './components/GlassLogoRevealCOde';
import IntroAnimation from './components/IntroAnimation';

const BottomNavBar = lazy(() => import('./components/ui/bottom-nav-bar'));
const COdeNavBar = lazy(() => import('./components/COdeNavBar'));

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
  return (
    <>
      <main
        data-testid="app"
        inert={!introDone}
        aria-hidden={introDone ? undefined : true}
        aria-live="polite"
        style={{ paddingBottom: 'calc(84px + env(safe-area-inset-bottom, 0px))' }}
      >
        {path === '/' ? <Home /> : <h1>{page?.label ?? 'Page not found'}</h1>}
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

function Home() {
  return (
    <>
        <h1>C-ODE</h1>
        <p>Platform initialization complete. Ready for UI component integration.</p>
        <p>
          Open the isolated original-component preview at <a href="/preview">/preview</a>
        </p>
        <p>
          Open the isolated C-ODE preview at <a href="/preview/c-ode">/preview/c-ode</a>
        </p>
    </>
  );
}
