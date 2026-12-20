import { useState } from 'react';

import GlassReveal21st from './components/GlassLogoReveal';
import GlassRevealCOde from './components/GlassLogoRevealCOde';
import IntroAnimation from './components/IntroAnimation';

export default function App() {
  const path = typeof window !== 'undefined' ? window.location.pathname : '';
  const isPreview = path === '/preview';
  const isCOdePreview = path === '/preview/c-ode';
  const [introDone, setIntroDone] = useState(false);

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

  // Existing home placeholder, with the one-shot intro playing over it on activation.
  return (
    <>
      <div data-testid="app" aria-hidden={introDone ? undefined : true}>
        <h1>C-ODE</h1>
        <p>Platform initialization complete. Ready for UI component integration.</p>
        <p>
          Open the isolated original-component preview at <a href="/preview">/preview</a>
        </p>
        <p>
          Open the isolated C-ODE preview at <a href="/preview/c-ode">/preview/c-ode</a>
        </p>
      </div>
      {!introDone && <IntroAnimation onComplete={() => setIntroDone(true)} />}
    </>
  );
}
