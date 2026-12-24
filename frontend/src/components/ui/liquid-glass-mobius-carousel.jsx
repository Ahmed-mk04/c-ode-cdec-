import {
  useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore,
} from "react";

/** Browse one or more photo decks. Wheel or swipe to explore, or click to tour them in sequence. */
export function LiquidGlassMobiusCarousel(props) {
  return <><style>{galleryStyles}</style><GalleryPair {...props} /></>;
}

/** Embed the individual carousel directly, with its own transport controls. */
export function LiquidGlassMobiusPlayer(props) {
  return <><style>{galleryStyles}</style><MobiusCarousel {...props} /></>;
}

export default LiquidGlassMobiusCarousel;

const TAU = Math.PI * 2;
const orbitStart = 0.315;
const deckGatherStart = 0.805;
const orbitEnd = deckGatherStart;
const maxSpread = 1.8 * 0.7;

const clamp = (value) => Math.max(0, Math.min(1, value));
const mix = (from, to, amount) => from + (to - from) * amount;
const length = (count) => Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
const extent = (pixels) => Number.isFinite(pixels) ? Math.max(1, pixels) : 1;

function transition(from, to, progress) {
  const t = clamp((progress - from) / (to - from));
  return t * t * (3 - 2 * t);
}

function getDeckLayout(width, height, count, presentation = "cycle", portrait = false) {
  const w = extent(width);
  const h = extent(height);
  const wide = transition(460, 1050, w);
  const browse = presentation === "browse" && count > 1;
  if (portrait) {
    // Leave clearance for the long edge as the far cards rotate sideways.
    const cardWidth = Math.min(w * mix(.285, .215, wide), h * .29, 300);
    return {
      width: w, height: h, count: length(count), browse, portrait,
      cardWidth, cardHeight: cardWidth * 1.5,
      perspective: Math.max(540, Math.min(1800, w * 1.4)),
      floorX: 0, floorY: h * .12,
      radiusX: Math.min(w * mix(.305, .35, wide), cardWidth * 2.5),
      radiusY: Math.min(h * .245, w * .36),
      radiusZ: cardWidth * .48,
      coilHeight: Math.min(h * .15, w * .18),
    };
  }
  // A readable foreground photo in a travelling deck can fill half the viewport.
  // In the interactive formation, reserve the centre and both sides for the rest of the set.
  const cardWidth = browse
    ? Math.min(w * mix(.34, .255, wide) * Math.min(1, 1.5 / Math.sqrt(Math.max(1, count / 3))), h * .43, 356)
    : Math.min(w * mix(0.56, 0.43, wide), h * 0.89, 610);
  const cardHeight = cardWidth * 0.69;
  return {
    width: w, height: h, count: length(count), cardWidth, cardHeight, browse,
    perspective: Math.max(540, Math.min(1800, w * 1.4)),
    floorX: w * mix(0.163, 0.21, wide),
    floorY: h * 0.215,
    radiusX: w * (browse ? mix(.32, .35, wide) : mix(0.285, 0.325, wide)),
    radiusY: browse ? Math.min(h * .29, w * .30) : Math.min(h * 0.105, cardHeight * 0.4),
    radiusZ: cardWidth * 0.30,
    coilHeight: browse ? Math.min(h * .20, w * .14) : Math.min(h * 0.165, cardHeight * 0.67),
  };
}

function getDeckImageStop(index, count, choreography) {
  const n = length(count);
  if (n <= 1) return 0;
  const i = Math.max(0, Math.min(n - 1, Number.isFinite(index) ? Math.floor(index) : 0));
  return mix(orbitStart, orbitEnd, i / (n * choreography.circuits));
}

/** Interpolate to a photo in the requested direction, including across the loop seam. */
function planDeckStep(from, index, by, count, choreography) {
  const target = getDeckImageStop(index, count, choreography);
  if (from < orbitStart || from > orbitEnd) return (t) => mix(from, target, t);

  const span = orbitEnd - orbitStart;
  const lap = span / choreography.circuits;
  let next = target + Math.floor((from - orbitStart) / lap) * lap;
  if (by > 0 && next < from) next += lap;
  if (by < 0 && next > from) next -= lap;
  return (t) => {
    const p = mix(from, next, t);
    if (p > orbitEnd) return p - span;
    if (p < orbitStart) return p + span;
    return p;
  };
}

function getPhase(t) {
  if (t <= .055 || t >= .965) return "Resting";
  if (t < .14) return "Lifting";
  if (t < orbitStart) return "Separating";
  if (t <= orbitEnd) return "Orbiting";
  return t < .89 ? "Gathering" : "Landing";
}

function travel(t, frames) {
  const position = clamp((t - orbitStart) / (orbitEnd - orbitStart)) * frames;
  const stop = Math.floor(position);
  // A brief pause with each photograph square to the viewer.
  return stop + transition(0.035, 0.965, position - stop);
}

function getDeckFrame(
  progress, layout, choreography, side, direction,
) {
  const { count, perspective, cardWidth, cardHeight } = layout;
  const t = count > 1 && Number.isFinite(progress) ? clamp(progress) : 0;
  const hand = side === "right" ? 1 : -1;
  const elevation = transition(.055, .185, t) * (1 - transition(.865, .965, t));
  const spread = transition(.14, .235, t) * (1 - transition(.845, .912, t));
  const unfolded = transition(.235, orbitStart, t) * (1 - transition(orbitEnd, .865, t));
  const steps = layout.browse
    ? clamp((t - orbitStart) / (orbitEnd - orbitStart)) * count * choreography.circuits
    : travel(t, count * choreography.circuits);
  const turns = count > 0 ? steps / count : 0;
  const active = count > 0 ? Math.round(steps) % count : -1;
  const poses = Array.from({ length: count }, (_, i) => {
    const slot = count > 1 ? i / (count - 1) : 0;
    // Several paper edges remain visible while the photographs are on the floor.
    // Limit the thickness of long galleries instead of fanning them across the stage.
    const edge = slot * Math.min(7, count - 1) * Math.min(3.5, cardWidth * .0105);
    const floorX = hand * (layout.floorX + edge * .25);
    const floorY = layout.floorY + edge - cardHeight * .06;
    const signed = slot * 2 - 1;
    const deckZ = mix(100, -50, slot) * maxSpread * Math.min(1.15, cardWidth / 460) * spread;
    const deckX = mix(floorX, hand * layout.floorX * .40, elevation)
      + (-hand * signed * cardWidth * (layout.portrait ? .65 : .26) - hand * layout.floorX * .40) * spread;
    const deckY = mix(floorY, -layout.radiusY * .37, elevation) - signed * cardHeight * .18 * spread;
    const deckRX = mix(65, 13, elevation);
    const deckRY = hand * mix(-9, 15, elevation) + hand * 28 * spread;
    const deckRZ = hand * mix(10 - slot * 1.3, 1, elevation) + hand * 6 * spread;

    const orbit = choreography.position((i / count - turns) * TAU, layout);
    const z = mix(deckZ, orbit.z, unfolded);
    // Projected coordinates make the travel fit an arbitrary host aspect ratio;
    // actual Z is retained for paint order and the perspective of tilted corners.
    const correction = (perspective - z) / perspective;
    return {
      x: mix(deckX, direction * orbit.x, unfolded) * correction,
      y: mix(deckY, orbit.y, unfolded) * correction,
      z,
      rx: mix(deckRX, orbit.rx, unfolded),
      ry: mix(deckRY, direction * orbit.ry, unfolded),
      rz: mix(deckRZ, direction * orbit.rz, unfolded),
      scale: mix(mix(1, .88, spread), orbit.scale, unfolded) * correction,
      opacity: 1,
      depth: z + (1 - slot) * .001,
    };
  });
  return { poses, active, phase: getPhase(t), elevation, unfolded };
}

/** When browsing ends midway around the loop, fold those actual poses back into the stack. */
function getLandingFrame(
  progress, from, layout, choreography, side, direction,
) {
  const frame = getDeckFrame(progress, layout, choreography, side, direction);
  const fold = transition(deckGatherStart, 0.89, progress);
  if (fold === 1) return frame;
  const origin = getDeckFrame(from, layout, choreography, side, direction);
  const poses = frame.poses.map((target, i) => {
    const start = origin.poses[i];
    return {
      x: mix(start.x, target.x, fold), y: mix(start.y, target.y, fold), z: mix(start.z, target.z, fold),
      rx: mix(start.rx, target.rx, fold), ry: mix(start.ry, target.ry, fold), rz: mix(start.rz, target.rz, fold),
      scale: mix(start.scale, target.scale, fold), depth: mix(start.depth, target.depth, fold), opacity: 1,
    };
  });
  const active = poses.length ? poses.reduce((front, pose, i) => pose.depth > poses[front].depth ? i : front, 0) : -1;
  return { poses, active, phase: "Gathering",
    elevation: mix(origin.elevation, frame.elevation, fold), unfolded: mix(origin.unfolded, frame.unfolded, fold) };
}

function targetsScrollableChild(event, stage, horizontal) {
  for (const target of event.composedPath()) {
    if (target === stage) break;
    if (!(target instanceof HTMLElement)) continue;
    if (target.isContentEditable || target.matches("input, select, textarea")) return true;
    const overflows = horizontal ? target.scrollWidth > target.clientWidth : target.scrollHeight > target.clientHeight;
    if (!overflows) continue;
    const style = getComputedStyle(target);
    if (/auto|scroll|overlay/.test(horizontal ? style.overflowX : style.overflowY)) return true;
  }
  return false;
}

/** One deliberate wheel or trackpad gesture advances one photograph on an open gallery. */
function useCarouselWheel(
  stageRef, enabled, onStep,
) {
  const callback = useRef(onStep);
  useLayoutEffect(() => { callback.current = onStep; }, [onStep]);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !enabled) return;
    let lastTime = -Infinity;
    let distance = 0;
    let lockedDirection = 0;
    let steppedAt = -Infinity;
    let peak = 0;

    const wheel = (event) => {
      if (event.defaultPrevented || !event.cancelable || event.ctrlKey || event.metaKey || event.altKey) return;
      const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      const raw = horizontal ? event.deltaX : event.deltaY;
      if (!raw || targetsScrollableChild(event, stage, horizontal)) return;
      event.preventDefault();
      const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1;
      const delta = raw * scale;
      const now = performance.now();
      if (now - lastTime > 160) {
        distance = 0;
        lockedDirection = 0;
        peak = 0;
      }
      lastTime = now;
      if (Math.sign(delta) === lockedDirection) {
        // Trackpad momentum fades out. A sustained wheel movement, on the
        // other hand, should carry the visitor through more than one photo.
        if (now - steppedAt < 360 || Math.abs(delta) < Math.max(2, peak * .33)) return;
      } else if (distance && Math.sign(distance) !== Math.sign(delta)) distance = 0;
      peak = Math.max(Math.abs(delta), peak * .96);
      distance += delta;
      if (Math.abs(distance) < (lockedDirection === Math.sign(delta) ? 95 : 26)) return;
      lockedDirection = distance > 0 ? 1 : -1;
      steppedAt = now;
      distance = 0;
      callback.current(lockedDirection);
    };

    stage.addEventListener("wheel", wheel, {passive: false});
    return () => stage.removeEventListener("wheel", wheel);
  }, [stageRef, enabled]);
}

const motionQuery = "(prefers-reduced-motion: reduce)";
const prefersStill = () => window.matchMedia(motionQuery).matches;
const serverMotion = () => true;

function watchPreference(change) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}

const strokes = {
  previous: "M14 5l-7 7 7 7",
  next: "M10 5l7 7-7 7",
  play: "M7 4.5v15l12-7.5Z",
  pause: "M8 5v14 M16 5v14",
  replay: "M4.5 10a7.7 7.7 0 1 1 .8 6.1 M4.5 4.5V10H10",
};

function Icon({ name }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
    strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={strokes[name]}/></svg>;
}

function DeckCarousel(props) {
  if (!props.images.length) return null;
  return <DeckPlayer key={[props.images.length, props.choreography.name, props.side, props.direction, props.autoPlay, props.presentation].join("/")} {...props}/>;
}

function CardFace({ image, portrait, onReady }) {
  return <>
    <img className="lgmobius-dc-image" src={image.src} alt={image.alt} draggable={false} decoding="async"
      onLoad={onReady} onError={onReady}/>
    <span className="lgmobius-dc-lens" aria-hidden="true"><img src={image.src} alt="" draggable={false} decoding="async"/></span>
    {portrait && <figcaption className="lgmobius-nameplate" aria-hidden="true">{image.title}</figcaption>}
  </>;
}

function CardReveal({ image, index, cards, layout, still, onReturn }) {
  const dialog = useRef(null);
  const panel = useRef(null);
  const motion = useRef(null);
  const progress = useRef(0);
  const returning = useRef(false);
  const title = useId();

  useLayoutEffect(() => {
    const modal = dialog.current;
    modal.showModal();
    return () => modal.close();
  }, []);

  useLayoutEffect(() => {
    // Match the stage camera and the frozen card before moving into the top layer.
    const source = cards.current[index];
    const stage = source.parentElement.getBoundingClientRect();
    const width = panel.current.offsetWidth;
    const x = stage.left + stage.width / 2 - innerWidth / 2;
    const y = stage.top + stage.height / 2 - innerHeight / 2;
    dialog.current.style.perspectiveOrigin = `${stage.left + stage.width / 2}px ${stage.top + stage.height / 2}px`;
    const duration = still ? 1 : 900;
    const animation = panel.current.animate([
      { transform: `translate(${x}px,${y}px) ${source.style.transform} scale(${layout.cardWidth / width})`, easing: "cubic-bezier(.22,.75,.32,1)" },
      { transform: "translate(0px,0px) translate3d(0px,0px,0px) rotateZ(0deg) rotateY(0deg) rotateX(0deg) scale(1) scale(1)", offset: .48, easing: "ease-in-out" },
      { transform: "rotateY(180deg)" },
    ], { duration, fill: "both" });
    motion.current = animation;
    animation.currentTime = progress.current * duration;
    if (returning.current) animation.reverse();
    animation.onfinish = () => {
      if (returning.current) onReturn(null);
    };
    return () => {
      progress.current = animation.currentTime / duration;
      animation.onfinish = null;
      animation.cancel();
    };
  }, [cards, index, layout, still, onReturn]);

  function dismiss() {
    if (returning.current) return;
    returning.current = true;
    motion.current.reverse();
  }

  return <dialog ref={dialog} className="deck-reveal" aria-labelledby={title}
    style={{ perspective: layout.perspective }}
    onKeyDown={event => event.stopPropagation()}
    onCancel={event => { event.preventDefault(); dismiss(); }}>
    <div className="deck-turn" ref={panel}>
      <figure className="lgmobius-dc-card" aria-hidden="true"><CardFace image={image} portrait /></figure>
      <div className="deck-reverse">
        <span className="deck-folio">C-ODE &nbsp; / &nbsp; {String(index + 1).padStart(2, "0")}</span>
        <h2 id={title}>{image.title}</h2>
        <span className="deck-ornament" aria-hidden="true">◆</span>
        <dl id={`${title}-copy`}>
          {image.questions.map(({ question, answer }) => (
            <div key={question}>
              <dt>{question}</dt>
              <dd>{answer}</dd>
            </div>
          ))}
        </dl>
        <span className="deck-return">Tap to return · Esc</span>
      </div>
      <button type="button" aria-label="Return to carousel" aria-describedby={`${title}-copy`} onClick={dismiss} />
    </div>
  </dialog>;
}

function DeckPlayer({
  images, label = "Photo gallery", choreography, side = "left", direction = 1, duration = 16, autoPlay = true,
  onComplete, wheelNavigation = false, closeAtEnd = false, presentation = "cycle", portrait = false,
  activated = true,
}) {
  const root = useRef(null);
  const scene = useRef(null);
  const shadow = useRef(null);
  const cards = useRef([]);
  const elapsed = useRef(0);
  const complete = useRef(onComplete);
  const closingFrom = useRef(null);
  const completionSent = useRef(false);
  const seek = useRef(0);
  const seekIndex = useRef(null);
  const touchStart = useRef(null);
  const activeRef = useRef(0);
  const id = useId();
  const count = images.length;
  const browse = presentation === "browse" && count > 1;
  const openStop = getDeckImageStop(0, count, choreography);
  const [active, setActive] = useState(0);
  const [revealed, setRevealed] = useState(null);
  const inspecting = revealed !== null;
  const [mode, setMode] = useState(activated ? (browse ? "opening" : autoPlay ? "playing" : "ready") : "opening");
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [coverReady, setCoverReady] = useState(false);
  const [motionOptIn, setMotionOptIn] = useState(false);
  const reduceMotion = useSyncExternalStore(watchPreference, prefersStill, serverMotion);
  const still = count === 1 || (reduceMotion && !motionOptIn);
  const [size, setSize] = useState({width: 0, height: 0});
  const layout = useMemo(() => getDeckLayout(size.width, size.height, count, presentation, portrait), [size, count, presentation, portrait]);
  useLayoutEffect(() => { complete.current = onComplete; }, [onComplete]);
  useEffect(() => {
    if (!activated) return;
    completionSent.current = false;
    elapsed.current = 0;
    setMode(browse ? "opening" : autoPlay ? "playing" : "ready");
  }, [activated, autoPlay, browse]);
  const finish = useCallback(() => {
    closingFrom.current = null;
    setMode("complete");
    if (!completionSent.current) {
      completionSent.current = true;
      complete.current?.();
    }
  }, []);

  useEffect(() => {
    if (!activated && mode !== "ready") setMode("ready");
  }, [activated, mode]);

  useLayoutEffect(() => {
    const stage = scene.current;
    const measure = () => {
      const width = stage.clientWidth, height = stage.clientHeight;
      setSize(last => last.width === width && last.height === height ? last : {width, height});
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const visibility = () => setPageVisible(!document.hidden);
    visibility();
    document.addEventListener("visibilitychange", visibility);
    // Observe the stage and allow regular document or nested-container scrolling.
    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting && entry.intersectionRatio >= 0.4);
    }, {threshold: [0, 0.4]});
    observer.observe(scene.current);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  const paint = useCallback((progress, stillIndex = activeRef.current) => {
    if (!root.current || !size.width || !size.height) return;
    const single = still && !browse;
    const display = still && browse ? getDeckImageStop(stillIndex, count, choreography) : progress;
    const frame = closingFrom.current === null
      ? getDeckFrame(still && browse ? openStop : display, layout, choreography, side, direction)
      : getLandingFrame(progress, closingFrom.current, layout, choreography, side, direction);
    const index = still ? stillIndex : frame.active;
    root.current.dataset.phase = single ? "Still" : frame.phase;
    root.current.dataset.progress = display.toFixed(5);
    root.current.dataset.motion = still ? "reduced" : "full";
    // Keep the cover above every paper edge, even when the deck is fully flat.
    const backToFront = frame.poses.map((_, i) => i).sort((a, b) => frame.poses[a].depth - frame.poses[b].depth);
    backToFront.forEach((i, rank) => {
      const card = cards.current[i];
      if (card) card.style.zIndex = String(still && i === index ? count + 1 : rank + 1);
    });
    cards.current.forEach((card, i) => {
      if (!card) return;
      const pose = frame.poses[i];
      card.style.transform = single ? "none" :
        `translate3d(${pose.x}px,${pose.y}px,${pose.z}px) rotateZ(${pose.rz}deg) rotateY(${pose.ry}deg) rotateX(${pose.rx}deg) scale(${pose.scale})`;
      card.style.opacity = String(single ? Number(i === index) : pose.opacity);
      card.dataset.active = String(i === index);
      card.style.setProperty("--lgmobius-dc-bearing", `${120 + pose.ry * .62 + pose.rz * .3}deg`);
      if (!card.hasAttribute("data-interactive")) {
        card.setAttribute("aria-hidden", String(i !== index && !(browse && frame.phase === "Orbiting")));
      }
    });
    if (shadow.current) {
      const lift = frame.elevation;
      const x = (side === "left" ? -1 : 1) * layout.floorX * (1 - lift);
      shadow.current.style.transform = `translate(-50%, -50%) translate(${x}px,${layout.floorY + layout.cardHeight * .19}px) scale(${1 + lift * .45})`;
      shadow.current.style.opacity = String(still ? 0 : .31 * (1 - lift));
    }
    if (activeRef.current !== index) {
      activeRef.current = index;
      setActive(index);
    }
  }, [browse, choreography, count, direction, layout, openStop, side, size, still]);

  useLayoutEffect(() => {
    if (still && closingFrom.current !== null) {
      elapsed.current = 1;
      paint(1, 0);
      finish();
    } else {
      paint(elapsed.current);
    }
  }, [paint, still, finish]);

  useEffect(() => {
    if (inspecting || !activated) return;
    const opening = mode === "opening";
    if (opening && still) {
      elapsed.current = openStop;
      setMode(browse ? "playing" : autoPlay ? "playing" : "ready");
      return;
    }
    if ((!opening && mode !== "playing") || still || !inView || !pageVisible || !coverReady || !size.width) return;
    const milliseconds = (Number.isFinite(duration) && duration > 0 ? duration : 16) * 1000;
    let previous;
    let request = 0;
    let held = 0;
    function tick(now) {
      const delta = previous === undefined ? 0 : now - previous;
      previous = now;
      if (opening) {
        elapsed.current = Math.min(openStop, elapsed.current + delta * openStop / 740);
        paint(elapsed.current);
        if (elapsed.current === openStop) {
          held += delta;
          if ((!autoPlay && browse) || held >= 680) {
            setMode(browse ? "playing" : autoPlay ? "playing" : "ready");
            return;
          }
        }
      } else {
        // Keep the orbit steady, with a separate short settling time at its end.
        const speed = !browse ? 1 / milliseconds : elapsed.current >= deckGatherStart
          ? (1 - deckGatherStart) / 790 : (deckGatherStart - openStop) / Math.max(800, milliseconds * .8);
        elapsed.current = Math.min(1, elapsed.current + delta * speed);
        paint(elapsed.current);
      }
      if (elapsed.current === 1) {
        finish();
      } else {
        request = requestAnimationFrame(tick);
      }
    }
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [inspecting, activated, mode, still, inView, pageVisible, coverReady, size.width, duration, paint, finish, autoPlay, browse, openStop]);

  useEffect(() => {
    if (inspecting || !browse || !still || mode !== "playing" || !inView || !pageVisible || !coverReady) return;
    const milliseconds = (Number.isFinite(duration) && duration > 0 ? duration : 16) * 1000;
    // Advance in discrete poses without animating between them.
    const timer = window.setInterval(() => {
      const next = activeRef.current + 1;
      if (next >= count) {
        finish();
      } else {
        elapsed.current = getDeckImageStop(next, count, choreography);
        paint(elapsed.current, next);
      }
    }, Math.max(450, milliseconds / count));
    return () => window.clearInterval(timer);
  }, [inspecting, browse, still, mode, inView, pageVisible, coverReady, duration, count, choreography, paint, finish]);

  useEffect(() => () => {
    cancelAnimationFrame(seek.current);
    seekIndex.current = null;
  }, [paint, pageVisible, inView]);

  function toggle() {
    cancelAnimationFrame(seek.current);
    seekIndex.current = null;
    if (still && !browse) {
      completionSent.current = false;
      elapsed.current = browse ? getDeckImageStop(activeRef.current, count, choreography) : 0;
      setMotionOptIn(true);
      setMode("playing");
    } else if (mode === "playing" || mode === "opening") {
      if (mode === "opening") {
        elapsed.current = openStop;
        paint(openStop);
      }
      setMode("paused");
    } else {
      if (mode === "complete") {
        completionSent.current = false;
        elapsed.current = browse ? openStop : 0;
        paint(elapsed.current, 0);
      }
      setMode("playing");
    }
  }

  function step(by) {
    if (closingFrom.current !== null) return;
    const current = seekIndex.current ?? activeRef.current;
    if (browse && current === 0 && by < 0 && closeAtEnd) {
      if (mode === "opening") {
        elapsed.current = openStop;
        paint(openStop, 0);
      }
      setMode("paused");
      return;
    }
    cancelAnimationFrame(seek.current);
    if (closeAtEnd && by > 0 && current === count - 1) {
      seekIndex.current = null;
      if (still) {
        elapsed.current = 1;
        paint(1, 0);
        finish();
      } else {
        closingFrom.current = elapsed.current;
        elapsed.current = deckGatherStart;
        paint(elapsed.current);
        setMode("playing");
      }
      return;
    }
    completionSent.current = false;
    const index = (current + by + count) % count;
    setMode("paused");
    if (still) {
      elapsed.current = getDeckImageStop(index, count, choreography);
      paint(elapsed.current, index);
      return;
    }
    // A gesture during opening should move through the fully open formation.
    const from = browse && elapsed.current < openStop ? openStop : elapsed.current;
    const position = planDeckStep(from, index, by, count, choreography);
    const started = performance.now();
    seekIndex.current = index;
    function glide(now) {
      const t = Math.min(1, (now - started) / 570);
      elapsed.current = position(t * t * (3 - 2 * t));
      paint(elapsed.current);
      if (t < 1) seek.current = requestAnimationFrame(glide);
      else seekIndex.current = null;
    }
    seek.current = requestAnimationFrame(glide);
  }

  const photo = images[active];
  useCarouselWheel(scene, activated && !inspecting && wheelNavigation && count > 1, step);
  const transport = (still && !browse) || mode === "ready" ? {name: "Play animation", icon: "play"}
    : mode === "complete" ? {name: "Replay animation", icon: "replay"}
    : mode === "playing" || mode === "opening" ? {name: "Pause animation", icon: "pause"}
    : {name: "Resume animation", icon: "play"};

  return <section ref={root} className="lgmobius-dc-carousel" aria-roledescription="carousel" aria-labelledby={id}
    data-side={side} data-direction={direction} data-path={choreography.name} data-mode={mode} data-presentation={presentation}
    onKeyDown={event => {
      if (count < 2 || event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.target === root.current && photo.questions && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        const trigger = cards.current[active].querySelector(".deck-inspect");
        trigger.focus({ preventScroll: true });
        trigger.click();
        return;
      }
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        step(event.key === "ArrowRight" ? 1 : -1);
      }
    }}>
    <div ref={scene} className="lgmobius-dc-scene" style={{perspective: layout.perspective}}
      onTouchStart={event => {
        const finger = event.touches[0];
        touchStart.current = event.touches.length === 1 ? {x: finger.clientX, y: finger.clientY} : null;
      }}
      onTouchCancel={() => {touchStart.current = null;}}
      onTouchEnd={event => {
        const start = touchStart.current, end = event.changedTouches[0];
        touchStart.current = null;
        if (!start || !end || count <= 1 || event.touches.length > 0) return;
        const dx = end.clientX - start.x, dy = end.clientY - start.y;
        if (browse && wheelNavigation) {
          const delta = Math.abs(dy) > Math.abs(dx) ? dy : dx;
          if (Math.abs(delta) > 48) {
            if (event.cancelable && event.target.closest(".deck-inspect")) event.preventDefault();
            step(delta < 0 ? 1 : -1);
          }
        } else if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          step(dx < 0 ? 1 : -1);
        }
      }}>
      <div className="lgmobius-dc-shadow" aria-hidden="true" ref={shadow} style={{width: layout.cardWidth, height: layout.cardHeight * .45}}/>
      {images.map((image, i) => <figure className="lgmobius-dc-card" key={i}
        data-interactive={image.questions ? true : undefined}
        data-revealed={revealed === i || undefined}
        ref={node => {cards.current[i] = node;}}
        style={{width: layout.cardWidth, height: layout.cardHeight, marginLeft: -layout.cardWidth / 2, marginTop: -layout.cardHeight / 2}}>
        <CardFace image={image} portrait={portrait} onReady={i === 0 ? () => setCoverReady(true) : undefined} />
        {image.questions && <button className="deck-inspect" type="button" aria-haspopup="dialog"
          aria-label={`Reveal ${image.title}`} onClick={() => {
            cancelAnimationFrame(seek.current);
            seekIndex.current = null;
            setRevealed(i);
          }} />}
      </figure>)}
    </div>
    {inspecting && <CardReveal image={images[revealed]} index={revealed} cards={cards}
      layout={layout} still={still} onReturn={setRevealed} />}
    <div className="lgmobius-dc-bar">
      <div className="lgmobius-dc-caption">
        <h2 id={id}>{label}</h2>
        <p>{photo.title}{photo.credit && <> <span aria-hidden="true">/</span> {photo.creditUrl
          ? <a href={photo.creditUrl} target="_blank" rel="noreferrer">{photo.credit}</a> : photo.credit}</>}</p>
      </div>
      {count > 1 &&
        <div className="lgmobius-dc-controls" role="group" aria-label="Gallery controls">
          <button type="button" aria-label="Previous photo" title="Previous photo" disabled={browse && closeAtEnd && active === 0 && seekIndex.current === null} onClick={() => step(-1)}><Icon name="previous"/></button>
          <span className="lgmobius-dc-count" aria-label={`Photo ${active + 1} of ${count}`}>{active + 1} / {count}</span>
          <button type="button" aria-label="Next photo" title="Next photo" onClick={() => step(1)}><Icon name="next"/></button>
          <button type="button" className="lgmobius-dc-play" aria-label={transport.name} title={transport.name} onClick={toggle}><Icon name={transport.icon}/></button>
        </div>
      }
    </div>
  </section>;
}

/** A three-dimensional strip whose two edges exchange places over one revolution. */
function band(angle, offset, layout) {
  const sine = Math.sin(angle), cosine = Math.cos(angle);
  const across = Math.cos(angle / 2) * offset;
  const rise = Math.sin(angle / 2) * offset;
  const verticalFit = Math.min(1, Math.max(.76, layout.height / layout.width));
  return {
    x: layout.radiusX * sine * (.91 + .17 * across),
    y: (layout.radiusY * (.76 * cosine - .49 * sine + .18 * cosine * across) - layout.coilHeight * rise) * verticalFit,
    z: layout.radiusZ * cosine * (1 + .32 * across),
  };
}

const mobius = {
  name: "mobius",
  circuits: 2,
  position(angle, layout) {
    const sine = Math.sin(angle), cosine = Math.cos(angle);
    const halfSine = Math.sin(angle / 2), halfCosine = Math.cos(angle / 2);
    const near = (cosine + 1) / 2, far = 1 - near;
    // Outer edge of a half-twisted band. At 2π a card is on the other edge;
    // at 4π it is back on its original edge with its original orientation.
    const radius = 1 + .36 * halfCosine;
    if (layout.browse) {
      // Adjust only the orbit target; the lift, stack and reveal use the original geometry.
      const orbit = band(angle, .58, layout);
      if (layout.portrait) {
        orbit.x *= .85;
        orbit.y *= .85;
        // Keep the returning strand visible behind the larger foreground cards.
        const lift = Math.min(layout.height * .12, layout.width * .22);
        orbit.y -= lift * Math.max(0, -halfSine) * far;
        // A tilted lower corner needs extra clearance on near-square stages.
        const clearance = transition(.13, .24, orbit.y / layout.height);
        orbit.y -= clearance * layout.cardHeight * .075;
      }
      return {
        ...orbit,
        rx: halfSine * far * 38, ry: sine * halfCosine * 28,
        rz: halfSine * far * 98 - sine * 24,
        scale: (.66 + .34 * near) * (layout.portrait ? 1.2 : 1),
      };
    }
    return {
      x: layout.radiusX * .73 * radius * sine,
      y: layout.radiusY * .62 * cosine * radius + layout.coilHeight * 1.18 * halfSine,
      z: layout.radiusZ * cosine * radius,
      rx: halfSine * far * 58,
      ry: sine * halfCosine * 50,
      rz: halfSine * far * 143,
      scale: .96 * (.38 + .62 * near * near),
    };
  },
};

function MobiusCarousel({
  label = "Fold studies", side = "right", direction = -1, duration = 19, ...props
}) {
  return <DeckCarousel {...props} label={label} side={side} direction={direction} duration={duration} choreography={mobius}/>;
}

/** Scope gesture activation to the pictured decks; everything else retains native scrolling. */
function useDeckOpener(
  root,
  open,
  releasedDeck,
  quietUntil,
  enabled,
) {
  const latestOpen = useRef(open);
  useLayoutEffect(() => { latestOpen.current = open; }, [open]);
  useEffect(() => {
    const element = root.current;
    if (!element || !enabled) return;
    let accumulated = 0;
    let lastDeck = -1;
    let lastWheel = 0;
    let finger = null;
    const choice = (target) => target instanceof Element
      ? target.closest("button[data-deck-index]") : null;

    const wheel = (event) => {
      if (event.defaultPrevented || !event.cancelable || event.ctrlKey || event.metaKey || event.altKey) return;
      const now = performance.now();
      const button = choice(event.target);
      if (element.dataset.sequence === "handoff") {
        event.preventDefault();
        quietUntil.current = now + 140;
        return;
      }
      // Momentum from the opening gesture must not skip the first photograph.
      if (!button) {
        if (now < quietUntil.current && event.target instanceof Element && event.target.closest(".lgmobius-gp-view")) {
          event.preventDefault();
        }
        return;
      }
      const index = Number(button.dataset.deckIndex);
      const raw = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      if (!raw || (releasedDeck.current === index && raw > 0)) return;
      event.preventDefault();
      const delta = raw * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientHeight : 1);
      if (now - lastWheel > 180 || index !== lastDeck) accumulated = 0;
      lastDeck = index;
      lastWheel = now;
      accumulated += delta;
      if (Math.abs(accumulated) < 10) return;
      accumulated = 0;
      quietUntil.current = now + 240;
      latestOpen.current(index);
    };

    const touchStart = (event) => {
      const button = choice(event.target);
      const first = event.touches[0];
      finger = button && event.touches.length === 1
        ? { index: Number(button.dataset.deckIndex), id: first.identifier, x: first.clientX, y: first.clientY } : null;
    };
    const touchMove = (event) => {
      if (!finger || event.touches.length !== 1 || !event.cancelable) { finger = null; return; }
      const touch = event.touches[0];
      if (touch.identifier !== finger.id) return;
      const dy = finger.y - touch.clientY, dx = finger.x - touch.clientX;
      if (releasedDeck.current === finger.index && dy > 0 && Math.abs(dy) >= Math.abs(dx)) return;
      if (Math.max(Math.abs(dy), Math.abs(dx)) < 8) return;
      event.preventDefault();
      const index = finger.index;
      finger = null;
      latestOpen.current(index);
    };
    const touchEnd = () => { finger = null; };
    element.addEventListener("wheel", wheel, { capture: true, passive: false });
    element.addEventListener("touchstart", touchStart, { passive: true });
    element.addEventListener("touchmove", touchMove, { passive: false });
    element.addEventListener("touchend", touchEnd);
    element.addEventListener("touchcancel", touchEnd);
    return () => {
      element.removeEventListener("wheel", wheel, true);
      element.removeEventListener("touchstart", touchStart);
      element.removeEventListener("touchmove", touchMove);
      element.removeEventListener("touchend", touchEnd);
      element.removeEventListener("touchcancel", touchEnd);
    };
  }, [root, releasedDeck, quietUntil, enabled]);
}

function DeckCover({ gallery, limit = 4 }) {
  return <span className="lgmobius-gp-stack" aria-hidden="true">
    {gallery.images.slice(0, limit).map((photo, i) =>
      <span key={photo.src} className="lgmobius-gp-print" style={{ "--sheet": i, zIndex: limit - i }}>
        <img src={gallery.cover ?? photo.src} alt="" draggable={false} decoding="async" />
        {gallery.logo && <img className="lgmobius-cover-logo" src={gallery.logo} alt="" draggable={false} />}
      </span>
    )}
  </span>;
}

function GalleryPair({ galleries, duration, className, style, portrait = false, embedded = false }) {
  const decks = useMemo(() => galleries.filter(gallery => gallery.images.length > 0), [galleries]);
  const [session, setSession] = useState(null);
  const deck = session?.phase === "open" ? decks[session.index] : undefined;
  const root = useRef(null);
  const view = useRef(null);
  const table = useRef(null);
  const choices = useRef([]);
  const restoreFocus = useRef(null);
  const focusPlayer = useRef(true);
  const releasedDeck = useRef(null);
  const quietUntil = useRef(0);
  const returnFrame = useRef(0);
  const heading = useId();

  function start(index, intent) {
    if (!decks[index]) return;
    // A click during the opening transition must not restart or duplicate it.
    if (session) return;
    releasedDeck.current = null;
    restoreFocus.current = null;
    focusPlayer.current = true;
    const scroller = table.current;
    if (scroller) {
      scroller.scrollTop = (scroller.scrollHeight - scroller.clientHeight) * index / Math.max(1, decks.length - 1);
    }
    setSession({index, intent, phase: "open"});
  }
  useDeckOpener(root, index => start(index, "scroll"), releasedDeck, quietUntil, !embedded && decks.length > 0);

  function close(finished) {
    if (!session) return;
    const ownedFocus = Boolean(root.current?.contains(document.activeElement));
    if (finished && session.phase === "open" && session.index + 1 < decks.length) {
      focusPlayer.current = ownedFocus;
      if (ownedFocus) restoreFocus.current = session.index + 1;
      setSession({...session, phase: "handoff"});
      return;
    }
    releasedDeck.current = session.index;
    quietUntil.current = 0;
    if (ownedFocus) restoreFocus.current = session.index;
    setSession(null);
  }

  function returnHomeDeck() {
    const carousel = root.current?.querySelector(".lgmobius-dc-carousel");
    if (!carousel) {
      setSession(null);
      return;
    }
    if (returnFrame.current) cancelAnimationFrame(returnFrame.current);
    const cards = [...carousel.querySelectorAll(".lgmobius-dc-card")];
    const begins = cards.map((card) => ({
      transform: card.style.transform,
      opacity: Number(card.style.opacity || 1),
    }));
    carousel.dataset.mode = "paused";
    const previousInline = carousel.style.pointerEvents;
    const previousProgress = Number(carousel.dataset.progress || 0);
    carousel.style.pointerEvents = "none";
    const durationMs = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 560;
    const started = performance.now();
    const tick = (now) => {
      const t = durationMs ? Math.min(1, (now - started) / durationMs) : 1;
      const eased = t * t * (3 - 2 * t);
      carousel.dataset.progress = String(previousProgress * (1 - eased));
      cards.forEach((card, index) => {
        const end = `translate3d(0,${index * 4}px,0) rotateX(16deg) rotateZ(${-4 + index * 2}deg)`;
        card.style.transform = t === 1 ? end : begins[index].transform;
        card.style.opacity = String(begins[index].opacity + (1 - begins[index].opacity) * eased);
      });
      if (t < 1) returnFrame.current = requestAnimationFrame(tick);
      else {
        returnFrame.current = 0;
        carousel.dataset.mode = "ready";
        carousel.dataset.progress = "0.00000";
        carousel.dataset.phase = "Resting";
        carousel.style.pointerEvents = previousInline;
        setSession(null);
      }
    };
    returnFrame.current = requestAnimationFrame(tick);
  }

  // Show the landed deck, then travel down the real scroll surface to the next pile.
  useLayoutEffect(() => {
    if (session?.phase !== "handoff" || !table.current) return;
    const scroller = table.current;
    const next = session.index + 1;
    if (!decks[next]) { setSession(null); return; }
    const from = scroller.scrollTop;
    const to = (scroller.scrollHeight - scroller.clientHeight) * next / Math.max(1, decks.length - 1);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const began = performance.now();
    let frame = 0;
    const travel = (now) => {
      const elapsed = now - began;
      const t = reduce ? 1 : Math.max(0, Math.min(1, (elapsed - 160) / 520));
      scroller.scrollTop = from + (to - from) * t * t * (3 - 2 * t);
      if (elapsed >= (reduce ? 140 : 820)) {
        setSession({index: next, intent: session.intent, phase: "open"});
      } else frame = requestAnimationFrame(travel);
    };
    frame = requestAnimationFrame(travel);
    return () => cancelAnimationFrame(frame);
  }, [session, decks]);

  useLayoutEffect(() => {
    if (deck && focusPlayer.current) {
      const player = view.current?.querySelector('[aria-roledescription="carousel"]');
      if (player) {
        player.tabIndex = -1;
        player.focus({ preventScroll: true });
      }
    } else if (restoreFocus.current !== null) {
      choices.current[restoreFocus.current]?.focus({ preventScroll: true });
      restoreFocus.current = null;
    }
  }, [session, deck]);

  if (!decks.length) return null;
  return <section ref={root} className={["lgmobius-gp-pair", className].filter(Boolean).join(" ")} style={style} data-style="mobius" data-sequence={session?.phase ?? "idle"}
    data-portrait={portrait || undefined}
    data-embedded={embedded || undefined}
    aria-label={portrait ? "Möbius deck" : "Möbius galleries"}
    onKeyDown={event => {
      if (session && event.key === "Escape") {
        event.preventDefault();
        close(false);
      }
    }}>
    {embedded && <div className="lgmobius-gp-inline" aria-hidden={!deck}>
      <MobiusCarousel images={decks[0].images} label={decks[0].label} side="left"
        portrait={portrait} presentation="browse" autoPlay={false} activated={Boolean(deck)} />
      {deck && <button className="lgmobius-gp-back" type="button" onClick={returnHomeDeck}>
        <span aria-hidden="true">←</span> Back to deck
      </button>}
    </div>}
    {!embedded && deck && session &&
        <div key={session.index} ref={view} className="lgmobius-gp-view">
          <MobiusCarousel duration={duration} images={deck.images} label={deck.label} side={session.index % 2 === 0 ? "left" : "right"}
            portrait={portrait} presentation="browse" autoPlay={session.intent === "tour"} wheelNavigation={!embedded} closeAtEnd onComplete={() => close(true)} />
        </div>}
    <div ref={table} className="lgmobius-gp-scroll" aria-hidden={deck ? true : undefined}>
        <div className="lgmobius-gp-table">
          <header className="lgmobius-gp-heading">
            {embedded ? <>
              <h2 id={heading}>{decks[0].label}</h2>
              <p>Open the deck, then select a card to reveal it.</p>
            </> : <>
              <h1 id={heading}>{portrait ? decks[0].label : "Möbius galleries"}</h1>
              <p><span className="lgmobius-gp-wheel-hint">Scroll over a deck to explore, or click to play.</span>
                <span className="lgmobius-gp-touch-hint">Swipe a deck to explore, or tap to play.</span></p>
            </>}
          </header>
          <div className="lgmobius-gp-choices" role="group" aria-labelledby={heading}>
            {decks.map((gallery, i) =>
              <button key={i} ref={node => { choices.current[i] = node; }} className="lgmobius-gp-choice"
                type="button" data-deck-index={i} aria-label={`Open ${gallery.label}, ${gallery.images.length} photos`}
                onPointerLeave={() => { if (releasedDeck.current === i) releasedDeck.current = null; }}
                onClick={() => start(i, "tour")}>
                <DeckCover gallery={gallery} limit={portrait ? 6 : 4} />
                <span className="lgmobius-gp-legend">
                  {!portrait && <span className="lgmobius-gp-name">{gallery.label}</span>}
                  <span className="lgmobius-gp-detail">{gallery.images.length} {portrait ? "cards" : gallery.images.length === 1 ? "photo" : "photos"}</span>
                  <span className="lgmobius-gp-open" aria-hidden="true">↗</span>
                </span>
              </button>
            )}
          </div>
        </div>
    </div>
  </section>;
}

const galleryStyles = `
.lgmobius-dc-carousel {
  --lgmobius-dc-field: #081c25;
  --lgmobius-dc-floor: #254d5a;
  --lgmobius-dc-ink: #f2f9f9;
  --lgmobius-dc-muted: #b6ccd1;
  --lgmobius-dc-focus: #a1f8ed;
  box-sizing: border-box;
  container: lgmobius-deck / inline-size;
  isolation: isolate;
  position: relative;
  width: 100%;
  min-width: 0;
  overflow: clip;
  color: var(--lgmobius-dc-ink);
  background: radial-gradient(ellipse at 28% 78%, var(--lgmobius-dc-floor), transparent 66%), var(--lgmobius-dc-field);
  color-scheme: dark;
  font: 400 14px/1.4 "Helvetica Neue", Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
}
.lgmobius-dc-carousel[data-path="mobius"] {
  --lgmobius-dc-field: #251824;
  --lgmobius-dc-floor: #543945;
  --lgmobius-dc-muted: #ddccd6;
  --lgmobius-dc-focus: #ffe0ed;
  background: radial-gradient(ellipse at 76% 76%, var(--lgmobius-dc-floor), transparent 66%), var(--lgmobius-dc-field);
}
.lgmobius-dc-carousel *, .lgmobius-dc-carousel *::before, .lgmobius-dc-carousel *::after { box-sizing: border-box; }
.lgmobius-dc-scene {
  position: relative;
  width: 100%;
  height: var(--lgmobius-dc-stage-height, clamp(245px, 49cqw, 620px));
  overflow: clip;
  isolation: isolate;
  perspective-origin: center;
  touch-action: pan-y pinch-zoom;
}
.lgmobius-dc-card, .lgmobius-dc-shadow { position: absolute; top: 50%; left: 50%; pointer-events: none; }
.lgmobius-dc-carousel[data-presentation="browse"] .lgmobius-dc-scene { touch-action: pinch-zoom; }
.lgmobius-dc-controls button:disabled { opacity: .38; cursor: default; }
.lgmobius-dc-card {
  --lgmobius-dc-rim: clamp(4px, .57cqw, 9px);
  --lgmobius-dc-radius: clamp(13px, 2cqw, 28px);
  margin: 0;
  isolation: isolate;
  overflow: hidden;
  border-radius: var(--lgmobius-dc-radius);
  background: linear-gradient(var(--lgmobius-dc-bearing, 125deg), #ffffff7d 0%, #f5ffff0a 26%, #0000001f 55%, #e6ffff3d 79%, #ffffff9c);
  box-shadow: 0 4px 10px -5px #0008, 0 16px 35px -18px #0009;
  -webkit-backdrop-filter: blur(5px) saturate(143%);
  backdrop-filter: blur(5px) saturate(143%);
}
.lgmobius-dc-carousel[data-mode="playing"] .lgmobius-dc-card { will-change: transform; }
.lgmobius-dc-card::after {
  content: "";
  position: absolute;
  inset: 0;
  border: 1px solid #ffffff6a;
  border-radius: inherit;
  box-shadow: inset 1px 2px 2px #fffffff0, inset -1px -2px 2px #d4ffffa3, inset -2px 2px 4px #fff2, inset 3px -2px 4px #0b152574;
  pointer-events: none;
  z-index: 3;
}
.lgmobius-dc-card .lgmobius-dc-image {
  position: absolute;
  inset: var(--lgmobius-dc-rim);
  z-index: 2;
  display: block;
  width: calc(100% - var(--lgmobius-dc-rim) * 2);
  height: calc(100% - var(--lgmobius-dc-rim) * 2);
  border-radius: calc(var(--lgmobius-dc-radius) - var(--lgmobius-dc-rim));
  object-fit: cover;
  user-select: none;
  box-shadow: 0 0 0 1px #e6f7fa75, 0 1px 4px #0008;
}
.lgmobius-dc-carousel[data-path="mobius"][data-presentation="browse"][data-motion="reduced"] .lgmobius-dc-card[data-active="true"] {
  outline: 3px solid var(--lgmobius-dc-focus);
  outline-offset: 3px;
}
/* A displaced, saturated image reflection is visible only inside the curved rim. */
.lgmobius-dc-lens { position: absolute; inset: 0; z-index: 1; border-radius: inherit; overflow: hidden; opacity: .72; }
.lgmobius-dc-lens img {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  transform: scale(1.12, 1.18);
  filter: blur(2px) saturate(1.7) brightness(1.25);
}
.lgmobius-dc-lens::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(var(--lgmobius-dc-bearing, 125deg), #fff9, transparent 18%, #0005 42%, transparent 61%, #fffc 90%, #fff1);
}
.lgmobius-dc-shadow {
  border-radius: 50%;
  background: radial-gradient(ellipse closest-side, #01070a 0%, #000a 52%, transparent 100%);
  transform-origin: center;
}
.lgmobius-dc-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 14px max(18px, 4cqw) max(22px, env(safe-area-inset-bottom));
}
.lgmobius-dc-caption { min-width: 0; }
.lgmobius-dc-caption h2 {
  margin: 0;
  color: var(--lgmobius-dc-ink);
  font: 500 clamp(21px, 2.7cqw, 40px)/1.07 "Helvetica Neue", Arial, sans-serif;
  letter-spacing: -.038em;
  overflow-wrap: anywhere;
}
.lgmobius-dc-caption p { margin: 5px 0 0; color: var(--lgmobius-dc-muted); font-size: 13px; line-height: 1.35; text-wrap: pretty; }
.lgmobius-dc-caption p span { padding-inline: 3px; }
.lgmobius-dc-caption a { color: inherit; text-decoration-color: currentColor; text-underline-offset: 3px; }
.lgmobius-dc-caption a:hover { color: var(--lgmobius-dc-ink); }
.lgmobius-dc-controls {
  display: flex;
  flex: none;
  align-items: center;
  padding: 2px 5px;
  border: 1px solid #ffffff38;
  border-radius: 99px;
  color: var(--lgmobius-dc-ink);
  background: linear-gradient(145deg, #ffffff21 1%, #ffffff08 43%, #06111930 64%, #ffffff15);
  box-shadow: inset 0 1px 1px #ffffffe0, inset 0 -1px 1px #e7ffff61, 0 5px 10px -5px #0007;
  -webkit-backdrop-filter: blur(12px) saturate(155%);
  backdrop-filter: blur(12px) saturate(155%);
}
.lgmobius-dc-controls button {
  display: grid;
  place-items: center;
  width: 43px;
  height: 43px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  color: inherit;
  background: transparent;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.lgmobius-dc-controls button:hover { background: #ffffff17; }
.lgmobius-dc-controls .lgmobius-dc-play { position: relative; margin-inline-start: 5px; }
.lgmobius-dc-controls .lgmobius-dc-play::before {
  content: ""; position: absolute; left: -3px; height: 18px;
  border-inline-start: 1px solid #ffffff40;
}
.lgmobius-dc-controls svg { width: 18px; height: 18px; }
.lgmobius-dc-count { min-width: 28px; text-align: center; white-space: nowrap; font-size: 12px; font-variant-numeric: tabular-nums; }
.lgmobius-dc-bar :focus-visible { outline: 2px solid var(--lgmobius-dc-focus); outline-offset: 3px; }
@container lgmobius-deck (max-width: 540px) {
  .lgmobius-dc-bar { flex-wrap: wrap; gap: 11px 9px; padding: 9px 16px max(16px, env(safe-area-inset-bottom)); }
  .lgmobius-dc-caption { flex: 1 1 110px; }
  .lgmobius-dc-caption h2 { font-size: 23px; }
  .lgmobius-dc-caption p { font-size: 12px; }
  .lgmobius-dc-controls { padding-inline: 2px; }
  .lgmobius-dc-controls button { width: 37px; height: 42px; }
}
@container lgmobius-deck (max-width: 310px) {
  .lgmobius-dc-caption { flex-basis: 100%; }
}

.lgmobius-gp-pair {
  --lgmobius-gp-height: var(--gallery-preview-height, clamp(380px, 63vw, 760px));
  --lgmobius-gp-air: #1d414a;
  --lgmobius-gp-dark: #071c22;
  --lgmobius-gp-soft: #b7d2d0;
  position: relative;
  isolation: isolate;
  width: 100%;
  height: var(--lgmobius-gp-height);
  min-height: 320px;
  overflow: hidden;
  container: lgmobius-pair / size;
  color: #f4f5f1;
  background: radial-gradient(ellipse at 45% 84%, var(--lgmobius-gp-air), var(--lgmobius-gp-dark) 80%);
  font: 400 16px/1.35 "Helvetica Neue", Arial, sans-serif;
  color-scheme: dark;
}
.lgmobius-gp-pair[data-style="mobius"] { --lgmobius-gp-air: #1d414a; --lgmobius-gp-dark: #071c22; --lgmobius-gp-soft: #b7d2d0; }
.lgmobius-gp-pair[data-embedded] { --lgmobius-gp-air: #1d414a; --lgmobius-gp-dark: #071c22; --lgmobius-gp-soft: #b7d2d0; }
.lgmobius-gp-pair *, .lgmobius-gp-pair *::before, .lgmobius-gp-pair *::after { box-sizing: border-box; }
.lgmobius-gp-scroll, .lgmobius-gp-view { position: absolute; inset: 0; }
.lgmobius-gp-scroll {
  --lgmobius-gp-travel: clamp(48px, 12cqh, 104px);
  overflow: auto;
  scrollbar-width: none;
}
.lgmobius-gp-scroll::-webkit-scrollbar { display: none; }
.lgmobius-gp-scroll[aria-hidden="true"] { visibility: hidden; }
.lgmobius-gp-view { z-index: 1; }
.lgmobius-gp-inline { position: absolute; inset: 0; z-index: 1; pointer-events: none; opacity: 0; transition: opacity 180ms ease; }
.lgmobius-gp-pair[data-sequence="open"] .lgmobius-gp-inline { pointer-events: auto; opacity: 1; }
.lgmobius-gp-pair[data-sequence="open"] .lgmobius-gp-scroll { visibility: visible; }
.lgmobius-gp-pair[data-sequence="open"] .lgmobius-gp-scroll { pointer-events: none; }
.lgmobius-gp-back {
  position: absolute;
  z-index: 3;
  top: clamp(12px, 3.4cqw, 42px);
  right: clamp(12px, 3.4cqw, 42px);
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 42px;
  padding: 0 15px;
  border: 1px solid #ebf5ff5c;
  border-radius: 999px;
  background: #0b1119a6;
  backdrop-filter: blur(12px);
  color: #f4f6f8;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
  transition: background .2s ease, color .2s ease;
}
.lgmobius-gp-back:hover { background: #18232bea; color: var(--deck-accent, #f4e542); }
.lgmobius-gp-back span { font-size: 18px; }
.lgmobius-gp-back:focus-visible { outline: 2px solid #d3f6ff; outline-offset: 3px; }
.lgmobius-gp-table {
  position: relative;
  display: flex;
  flex-direction: column;
  height: calc(100% + var(--lgmobius-gp-travel));
  padding: clamp(19px, 4cqw, 64px);
}
.lgmobius-gp-heading { position: sticky; top: clamp(13px, 2.6cqw, 38px); z-index: 1; pointer-events: none; }
.lgmobius-gp-heading h1 { margin: 0; font-size: clamp(23px, 2.7cqw, 46px); font-weight: 500; line-height: 1.05; letter-spacing: -.055em; }
.lgmobius-gp-heading p { margin: 8px 0 0; color: var(--lgmobius-gp-soft); font-size: clamp(13px, 1.1cqw, 17px); }
.lgmobius-gp-touch-hint { display: none; }
@media (pointer: coarse) {
  .lgmobius-gp-wheel-hint { display: none; }
  .lgmobius-gp-touch-hint { display: inline; }
}
.lgmobius-gp-choices {
  flex: 1;
  min-height: 0;
  width: min(100%, 1320px);
  margin-inline: auto;
  display: flex;
  align-items: center;
  justify-content: space-around;
  gap: 4%;
}
.lgmobius-gp-choice {
  --tilt: -8deg;
  --splay: -1.8deg;
  flex: 1 1 0;
  min-width: 0;
  max-width: 530px;
  display: grid;
  justify-items: center;
  border: 0;
  border-radius: 12px;
  padding: clamp(6px, 1.5cqw, 22px);
  background: transparent;
  color: inherit;
  cursor: pointer;
  font: inherit;
  -webkit-tap-highlight-color: transparent;
}
.lgmobius-gp-choice { transform: translateY(calc(-.24 * var(--lgmobius-gp-travel))); }
.lgmobius-gp-choice:nth-child(even) { --tilt: 8deg; --splay: 1.8deg; transform: translateY(calc(.24 * var(--lgmobius-gp-travel))); }
.lgmobius-gp-choice:focus-visible, .lgmobius-gp-back:focus-visible { outline: 2px solid #d3f6ff; outline-offset: 3px; }
.lgmobius-gp-stack {
  position: relative;
  display: block;
  width: min(88%, 430px, 68cqh);
  aspect-ratio: 1.6;
  perspective: 1000px;
  pointer-events: none;
}
.lgmobius-gp-pair[data-embedded] .lgmobius-gp-stack { width: min(88%, 430px, 68cqh); aspect-ratio: 2 / 3; }
.lgmobius-gp-pair[data-embedded] .lgmobius-gp-choices { flex: none; align-items: center; justify-content: center; }
.lgmobius-gp-pair[data-embedded] .lgmobius-gp-choice { --tilt: -4deg; --splay: 2deg; flex: none; align-self: center; width: min(62cqw, 36cqh, 320px); padding: 0; }
.lgmobius-gp-pair[data-embedded] .lgmobius-gp-print { transform: translateY(calc(var(--sheet) * 4px)) rotateX(16deg) rotateZ(calc(var(--tilt) + var(--sheet) * var(--splay))); }
.lgmobius-gp-pair[data-embedded] .lgmobius-gp-legend { width: max(100%, 180px); margin-top: clamp(40px, 7cqh, 64px); }
.lgmobius-gp-stack::before {
  content: "";
  position: absolute;
  inset: 50% -2% -1%;
  border-radius: 50%;
  transform: rotate(var(--tilt)) scale(.97, .7);
  background: #030509;
  opacity: .52;
  filter: blur(14px);
}
.lgmobius-gp-print {
  position: absolute;
  inset: 0;
  overflow: hidden;
  display: block;
  padding: 2px;
  border-radius: clamp(5px, .8cqw, 14px);
  background: linear-gradient(130deg, #fffd, #a6c8d280 40%, #3a4548 72%, #e9fcff);
  box-shadow: 0 1px 0 #e7feffb8, 0 3px 5px #070b0e73;
  transform: translateY(calc(var(--sheet) * 4px)) rotate(var(--tilt)) rotateX(46deg) rotateZ(calc(var(--sheet) * var(--splay)));
  transition: transform .26s ease;
}
.lgmobius-gp-print img { display: block; width: 100%; height: 100%; object-fit: cover; border-radius: inherit; }
.lgmobius-gp-print::after {
  content: "";
  position: absolute;
  inset: 2px;
  border-radius: inherit;
  box-shadow: inset 0 1px 1px #fffe, inset 0 -2px 3px #a0c1cc80;
  background: linear-gradient(145deg, #d4f5ff1c, transparent 34%);
}
@media (hover: hover) {
  .lgmobius-gp-choice:hover .lgmobius-gp-print {
    transform: translateY(calc(var(--sheet) * 4px - 5px)) rotate(var(--tilt)) rotateX(36deg) rotateZ(calc(var(--sheet) * var(--splay)));
  }
}
.lgmobius-gp-pair[data-embedded] .lgmobius-gp-stack::before { background: #030509; opacity: .52; filter: blur(14px); }
.lgmobius-gp-legend {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 3px 16px;
  width: min(88%, 430px, 68cqh);
  margin-top: clamp(23px, min(4cqw, 7cqh), 48px);
  text-align: left;
}
.lgmobius-gp-name { font-size: clamp(17px, 2.2cqw, 32px); font-weight: 500; line-height: 1.12; letter-spacing: -.045em; }
.lgmobius-gp-detail { grid-row: 2; grid-column: 1; font-size: clamp(11px, 1cqw, 14px); color: var(--lgmobius-gp-soft); }
.lgmobius-gp-open {
  grid-column: 2;
  grid-row: 1 / 3;
  border: 1px solid #e1f3ff65;
  border-radius: 50%;
  display: grid;
  place-items: center;
  width: clamp(30px, 3.1cqw, 43px);
  aspect-ratio: 1;
  background: #d6ebee0d;
}
.lgmobius-gp-view > .lgmobius-dc-carousel { display: grid; grid-template-rows: minmax(0, 1fr) auto; height: 100%; --lgmobius-dc-stage-height: 100%; }
.lgmobius-gp-view > section:focus { outline: none; }
.lgmobius-gp-back {
  position: absolute;
  z-index: 2;
  top: clamp(12px, 3.4cqw, 42px);
  right: clamp(12px, 3.4cqw, 42px);
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 42px;
  padding: 0 15px;
  border: 1px solid #ebf5ff5c;
  border-radius: 999px;
  background: #0b1119a6;
  backdrop-filter: blur(12px);
  color: #f4f6f8;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
}
.lgmobius-gp-back:hover { background: #18232bea; }
.lgmobius-gp-back span { font-size: 18px; }
@container lgmobius-pair (max-width: 650px) and (min-height: 470px) {
  .lgmobius-gp-choices { flex-direction: column; justify-content: center; align-items: start; gap: clamp(10px, 3cqh, 36px); }
  .lgmobius-gp-choice { width: 74%; align-self: start; flex: 0 1 auto; padding: 3px; }
  .lgmobius-gp-choice:nth-child(even) { align-self: end; }
  .lgmobius-gp-stack, .lgmobius-gp-legend { width: min(94%, 33cqh, 310px); }
  .lgmobius-gp-name { font-size: clamp(18px, 4.5cqw, 25px); }
  .lgmobius-gp-open { width: 32px; }
}
@container lgmobius-pair (max-width: 480px) and (max-height: 469px) {
  .lgmobius-gp-choices { gap: 12px; }
  .lgmobius-gp-choice { padding: 3px; }
  .lgmobius-gp-stack, .lgmobius-gp-legend { width: 100%; }
  .lgmobius-gp-legend { grid-template-columns: 1fr; }
  .lgmobius-gp-open { display: none; }
}
.lgmobius-gp-pair[data-portrait] .lgmobius-gp-scroll { --lgmobius-gp-travel: 0px; }
.lgmobius-gp-pair[data-portrait] .lgmobius-gp-table {
  padding: clamp(12px, 3cqh, 40px);
  justify-content: center;
}
.lgmobius-gp-pair[data-portrait] .lgmobius-gp-heading {
  position: absolute;
  text-align: center;
  inset: 3cqh 0 auto;
}
.lgmobius-gp-pair[data-portrait] .lgmobius-gp-choices {
  flex: none;
  align-items: center;
  justify-content: center;
}
.lgmobius-gp-pair[data-portrait] .lgmobius-gp-choice {
  --tilt: -4deg;
  --splay: 2deg;
  flex: none;
  align-self: center;
  width: min(62cqw, 36cqh, 320px);
  padding: 0;
}
.lgmobius-gp-pair[data-portrait] .lgmobius-gp-stack {
  width: 100%;
  aspect-ratio: 2 / 3;
}
.lgmobius-gp-pair[data-portrait] .lgmobius-gp-print {
  transform: translateY(calc(var(--sheet) * 4px)) rotateX(16deg) rotateZ(calc(var(--tilt) + var(--sheet) * var(--splay)));
}
@media (hover: hover) {
  .lgmobius-gp-pair[data-portrait] .lgmobius-gp-choice:hover .lgmobius-gp-print {
    transform: translateY(calc(var(--sheet) * 4px - 5px)) rotateX(8deg) rotateZ(calc(-6deg + var(--sheet) * 3deg));
  }
}
.lgmobius-gp-pair[data-portrait] .lgmobius-gp-legend {
  width: max(100%, 180px);
  margin-top: clamp(40px, 7cqh, 64px);
}
@container lgmobius-pair (max-height: 540px) {
  .lgmobius-gp-pair[data-portrait] .lgmobius-gp-heading { display: none; }
}
@media (prefers-reduced-motion: no-preference) {
  .lgmobius-gp-table, .lgmobius-gp-view { animation: lgmobius-gp-appear .2s ease-out both; }
  @keyframes lgmobius-gp-appear { from { opacity: 0; } to { opacity: 1; } }
}
@media (prefers-reduced-motion: reduce) { .lgmobius-gp-print { transition: none; } }
`;
