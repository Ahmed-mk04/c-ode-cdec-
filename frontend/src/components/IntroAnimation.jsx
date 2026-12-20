import * as React from 'react';

import GlassRevealCOde from './GlassLogoRevealCOde';
import cOdeIconUrl from '../assets/c-ode-icon.svg';
import cOdeFullLogoUrl from '../assets/logos/c-ode-full-logo.svg';
import cdecLogoWhiteUrl from '../assets/logos/cdec-logo-white.svg.svg';

const FADE_MS = 650;
const REDUCED_FADE_MS = 250;
const SKIP_FADE_MS = 250;
const LOCKUP_MOVE_MS = 550;
const WORDMARK_DELAY_MS = 150;
const WORDMARK_FADE_MS = 450;
const CLUB_DELAY_MS = 300;
const CLUB_FADE_MS = 500;
const HOLD_MS = 1100;
const STATIC_HOLD_MS = 1100;
const PLAYBACK_FAILSAFE_MS = 8000;

// Matches the settled bare C-ODE symbol of GlassRevealCOde:
// min(tileSize 256, min(vw,vh)/1.75) * final logo width factor (~0.4591).
const SYMBOL_WIDTH = 'min(117.5px, 26.24vmin)';
const BRAND_GAP = 'clamp(6px, 1.8vmin, 16px)';
const SEPARATOR_HEIGHT = 'clamp(44px, 11vmin, 80px)';

// Original cdec-logo-white.svg content sits at x 86..426, y 66..456 inside its
// 512 x 512 viewBox. Size it so its visible height is 75% of the C-ODE wordmark
// ink height (125/180 of the symbol width): 0.75 * 125/180 = 0.520833 * sym-w.
const CDEC_BOX = 'calc(var(--sym-w) * 0.683761)';
const CDEC_VISIBLE_WIDTH = 'calc(var(--sym-w) * 0.45406)';
const CDEC_VISIBLE_HEIGHT = 'calc(var(--sym-w) * 0.520833)';
const CDEC_OFFSET_LEFT = 'calc(var(--sym-w) * -0.11485)';
const CDEC_OFFSET_TOP = 'calc(var(--sym-w) * -0.088141)';

// Original c-ode-full-logo.svg geometry (viewBox 600 x 180): the yellow icon
// occupies x 20..200 / y 20..160, the white wordmark starts at x 230.
const EVENT_BOX_WIDTH = 'calc(var(--sym-w) * 3.333333)';
const EVENT_BOX_HEIGHT = 'var(--sym-w)';
const EVENT_BOX_PULL_LEFT = 'calc(var(--sym-w) * -0.111111)';
const EVENT_ICON_LEFT = 'calc(var(--sym-w) * 0.111111)';
const EVENT_ICON_TOP = 'calc(var(--sym-w) * 0.111111)';
const EVENT_ICON_HEIGHT = 'calc(var(--sym-w) * 0.777778)';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const startView = () => {
  const reduced = prefersReducedMotion();
  return {
    phase: reduced ? 'static' : 'playing',
    visual: reduced ? 'static' : 'glass',
    reduced,
    lockupStarted: false,
    clubShown: false,
    skipped: false,
  };
};

const idleView = {
  phase: 'idle',
  visual: 'static',
  reduced: false,
  lockupStarted: false,
  clubShown: false,
  skipped: false,
};

/**
 * Reusable one-shot C-ODE intro overlay.
 *
 * Sequence: approved Liquid Glass symbol reveal -> the animated symbol glides
 * left into the icon slot of the original C-ODE event logo while its wordmark
 * (clipped from the original asset) fades in to the right -> the smaller CDEC
 * club logo and a thin vertical separator fade in on the left -> brief hold ->
 * smooth fade into the page underneath.
 *
 * - Plays once per activation (`active` true on mount, or a false -> true
 *   transition), with no loop and no click-to-replay.
 * - Skip cancels the sequence and fades straight into the page.
 * - `active` keeps the intro idle while false so a future synchronized cinematic
 *   opening can hold it until the opening trailer ends, then activate it.
 * - Reduced motion or a WebGL/engine failure shows the static complete lockup
 *   on #061B24, then fades and completes normally.
 * - `onComplete` fires once after the fade, with the reveal engine unmounted.
 */
function IntroAnimation({ active = true, onComplete, style }) {
  const [view, setView] = React.useState(() => ({
    ...(active ? startView() : idleView),
    activation: active ? 1 : 0,
  }));
  const [layout, setLayout] = React.useState({ x: 0, y: 0, scale: 1 });
  const activeRef = React.useRef(active);
  const nextActivationRef = React.useRef(1);
  const completedActivationRef = React.useRef(0);
  const overlayRef = React.useRef(null);
  const rowRef = React.useRef(null);
  const spacerRef = React.useRef(null);

  const rendered = view.phase !== 'idle' && view.phase !== 'done';

  // A false -> true `active` transition is a new intro activation.
  React.useEffect(() => {
    if (activeRef.current === active) return;
    activeRef.current = active;
    if (active) {
      nextActivationRef.current += 1;
      setView({ ...startView(), activation: nextActivationRef.current });
    } else {
      setView((v) => ({ ...v, ...idleView }));
    }
  }, [active]);

  const handleRevealEnd = React.useCallback(() => {
    setView((v) =>
      v.phase === 'playing' ? { ...v, phase: 'composing', lockupStarted: true } : v
    );
  }, []);

  const handleFallback = React.useCallback(() => {
    setView((v) =>
      v.phase === 'playing'
        ? { ...v, phase: 'static', visual: 'static', lockupStarted: false, clubShown: false }
        : v
    );
  }, []);

  const handleSkip = React.useCallback(() => {
    setView((v) =>
      v.phase === 'playing' || v.phase === 'composing' || v.phase === 'holding' || v.phase === 'static'
        ? { ...v, phase: 'fading', skipped: true }
        : v
    );
  }, []);

  // Measure where the animated glass symbol must land to sit in the icon slot of
  // the event logo, and uniformly fit the lockup inside narrow viewports while
  // keeping it centered. The glass layer and the DOM lockup share the same scale.
  React.useLayoutEffect(() => {
    if (!rendered) return undefined;
    const overlay = overlayRef.current;
    const row = rowRef.current;
    const spacer = spacerRef.current;
    if (!overlay || !row || !spacer) return undefined;

    const measure = () => {
      const o = overlay.getBoundingClientRect();
      const rowRect = row.getBoundingClientRect();
      const naturalWidth = row.offsetWidth;
      if (!o.width || !naturalWidth) return;

      const currentScale = rowRect.width / naturalWidth;
      const sidePadding = Math.max(12, Math.min(24, o.width * 0.04));
      const available = Math.max(0, o.width - sidePadding * 2);
      const scale = naturalWidth > available ? available / naturalWidth : 1;

      const s = spacer.getBoundingClientRect();
      const ocx = o.left + o.width / 2;
      const ocy = o.top + o.height / 2;
      const localX = (s.left + s.width / 2 - ocx) / currentScale;
      const localY = (s.top + s.height / 2 - ocy) / currentScale;

      const next = {
        x: -localX * scale,
        y: -localY * scale,
        scale,
      };
      setLayout((prev) =>
        Math.abs(prev.x - next.x) < 0.01 &&
        Math.abs(prev.y - next.y) < 0.01 &&
        Math.abs(prev.scale - next.scale) < 0.0001
          ? prev
          : next
      );
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(overlay);
    ro.observe(row);
    ro.observe(spacer);
    return () => ro.disconnect();
  }, [rendered, view.activation]);

  // Safety net: if the reveal never reports completion (failed logo, lost context),
  // fall back to the static lockup instead of holding the page hostage.
  React.useEffect(() => {
    if (view.phase !== 'playing') return undefined;
    const id = window.setTimeout(handleFallback, PLAYBACK_FAILSAFE_MS);
    return () => window.clearTimeout(id);
  }, [view.phase, handleFallback]);

  // After the reveal: the glass symbol glides left and the wordmark fades in to its
  // right; the CDEC logo + separator follow after a subtle delay, then hold briefly.
  React.useEffect(() => {
    if (view.phase !== 'composing') return undefined;
    const clubTimer = window.setTimeout(() => {
      setView((v) => (v.phase === 'composing' ? { ...v, clubShown: true } : v));
    }, CLUB_DELAY_MS);
    const holdTimer = window.setTimeout(() => {
      setView((v) => (v.phase === 'composing' ? { ...v, phase: 'holding' } : v));
    }, CLUB_DELAY_MS + CLUB_FADE_MS);
    return () => {
      window.clearTimeout(clubTimer);
      window.clearTimeout(holdTimer);
    };
  }, [view.phase, view.activation]);

  // Hold the complete composition briefly, then fade into the homepage.
  React.useEffect(() => {
    if (view.phase !== 'holding') return undefined;
    const id = window.setTimeout(() => {
      setView((v) => (v.phase === 'holding' ? { ...v, phase: 'fading' } : v));
    }, HOLD_MS);
    return () => window.clearTimeout(id);
  }, [view.phase, view.activation]);

  // Static fallback (reduced motion, WebGL unavailable/failed): hold, then fade.
  React.useEffect(() => {
    if (view.phase !== 'static') return undefined;
    const id = window.setTimeout(() => {
      setView((v) => (v.phase === 'static' ? { ...v, phase: 'fading' } : v));
    }, STATIC_HOLD_MS);
    return () => window.clearTimeout(id);
  }, [view.phase, view.activation]);

  const fadeMs = view.skipped ? SKIP_FADE_MS : view.reduced ? REDUCED_FADE_MS : FADE_MS;

  // Let the CSS opacity transition finish, then unmount the engine and notify completion.
  React.useEffect(() => {
    if (view.phase !== 'fading') return undefined;
    const id = window.setTimeout(() => {
      setView((v) => (v.phase === 'fading' ? { ...v, phase: 'done' } : v));
    }, fadeMs);
    return () => window.clearTimeout(id);
  }, [view.phase, view.activation, fadeMs]);

  React.useEffect(() => {
    if (view.phase !== 'done' || completedActivationRef.current === view.activation) return;
    completedActivationRef.current = view.activation;
    onComplete?.();
  }, [view.phase, view.activation, onComplete]);

  if (!rendered) return null;

  const glass = view.visual === 'glass';
  const still = !glass;
  const fading = view.phase === 'fading';
  const wordmarkVisible = still || view.lockupStarted;
  const clubVisible = still || view.clubShown;
  const shifted = glass && view.lockupStarted;
  const noTransition = view.reduced || still;

  return (
    <div
      ref={overlayRef}
      data-testid="intro-animation"
      data-phase={view.phase}
      style={{
        '--sym-w': SYMBOL_WIDTH,
        '--brand-gap': BRAND_GAP,
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        overflow: 'hidden',
        backgroundColor: '#061B24',
        opacity: fading ? 0 : 1,
        transition: `opacity ${fadeMs}ms ease`,
        ...style,
      }}
    >
      {/* The approved Liquid Glass reveal stays untouched, full-viewport; after it
          finishes the whole layer glides left with the symbol into its icon slot. */}
      {glass && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: shifted
              ? `translate(${-layout.x}px, ${-layout.y}px) scale(${layout.scale})`
              : 'translate(0px, 0px) scale(1)',
            transition: noTransition
              ? 'none'
              : `transform ${LOCKUP_MOVE_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
          }}
        >
          <GlassRevealCOde
            className="intro-glass"
            loop={false}
            onRevealEnd={handleRevealEnd}
            onFallback={handleFallback}
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
            }}
          />
        </div>
      )}

      {/* Centered horizontal brand lockup: [CDEC] | [glass icon + original wordmark].
          The event box keeps the original 600:180 proportions; its clipped image
          shows only the wordmark, so the C-ODE icon is never duplicated. */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}
      >
        <div
          ref={rowRef}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `scale(${layout.scale})`,
            transformOrigin: 'center center',
          }}
        >
          <div
            aria-hidden={!clubVisible}
            style={{
              position: 'relative',
              flex: 'none',
              width: CDEC_VISIBLE_WIDTH,
              height: CDEC_VISIBLE_HEIGHT,
              opacity: clubVisible ? 1 : 0,
              transition: noTransition ? 'none' : `opacity ${CLUB_FADE_MS}ms ease`,
            }}
          >
            <img
              src={cdecLogoWhiteUrl}
              alt="CDEC"
              draggable={false}
              style={{
                position: 'absolute',
                left: CDEC_OFFSET_LEFT,
                top: CDEC_OFFSET_TOP,
                display: 'block',
                width: CDEC_BOX,
                height: CDEC_BOX,
                maxWidth: 'none',
                userSelect: 'none',
              }}
            />
          </div>

          <div
            aria-hidden="true"
            style={{
              flex: 'none',
              width: '1px',
              height: SEPARATOR_HEIGHT,
              marginLeft: 'var(--brand-gap)',
              marginRight: 'var(--brand-gap)',
              borderRadius: '999px',
              backgroundColor: 'rgba(255, 255, 255, 0.28)',
              opacity: clubVisible ? 1 : 0,
              transition: noTransition ? 'none' : `opacity ${CLUB_FADE_MS}ms ease`,
            }}
          />

          <div
            style={{
              position: 'relative',
              flex: 'none',
              width: EVENT_BOX_WIDTH,
              height: EVENT_BOX_HEIGHT,
              marginLeft: EVENT_BOX_PULL_LEFT,
            }}
          >
            <img
              src={cOdeFullLogoUrl}
              alt=""
              aria-hidden="true"
              draggable={false}
              style={{
                position: 'absolute',
                inset: 0,
                display: 'block',
                width: '100%',
                height: '100%',
                clipPath: 'inset(0 0 0 36%)',
                WebkitClipPath: 'inset(0 0 0 36%)',
                opacity: wordmarkVisible ? 1 : 0,
                transition: noTransition
                  ? 'none'
                  : `opacity ${WORDMARK_FADE_MS}ms ease ${WORDMARK_DELAY_MS}ms`,
                userSelect: 'none',
              }}
            />

            <div
              ref={spacerRef}
              style={{
                position: 'absolute',
                left: EVENT_ICON_LEFT,
                top: EVENT_ICON_TOP,
                width: 'var(--sym-w)',
                height: EVENT_ICON_HEIGHT,
              }}
            >
              {still && (
                <img
                  src={cOdeIconUrl}
                  alt="C-ODE"
                  draggable={false}
                  style={{
                    display: 'block',
                    width: '100%',
                    height: '100%',
                    userSelect: 'none',
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {!fading && (
        <button
          type="button"
          data-testid="intro-skip"
          aria-label="Skip intro"
          onClick={handleSkip}
          style={{
            position: 'absolute',
            right: 'clamp(14px, 2.4vmin, 24px)',
            bottom: 'clamp(14px, 2.4vmin, 24px)',
            zIndex: 3,
            padding: '8px 16px',
            borderRadius: '999px',
            border: '1px solid rgba(255, 255, 255, 0.32)',
            backgroundColor: 'rgba(6, 27, 36, 0.6)',
            color: '#FFFFFF',
            fontFamily: 'Montserrat, "Century Gothic", Arial, sans-serif',
            fontSize: '13px',
            fontWeight: 500,
            letterSpacing: '0.04em',
            lineHeight: 1,
            cursor: 'pointer',
            pointerEvents: 'auto',
          }}
        >
          Skip
        </button>
      )}
    </div>
  );
}

export { IntroAnimation };
export default IntroAnimation;
