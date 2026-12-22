import { useEffect, useRef } from "react";
import "./HomeSections.css";

const QUIET_MS = 200;
const TOUCH_SLOP = 8;
const TOUCH_DISTANCE = 40;
const TOUCH_FLICK_DISTANCE = 18;
const TOUCH_VELOCITY = 0.45;
const MIN_SCROLL_MS = 520;
const MAX_SCROLL_MS = 860;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2;
}

function readSections(root) {
  const viewport = window.innerHeight;
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - viewport);
  return [...root.querySelectorAll("[data-home-section]")].map((element) => {
    const rect = element.getBoundingClientRect();
    return {
      element,
      height: rect.height,
      top: clamp(rect.top + window.scrollY, 0, maxScroll),
    };
  });
}

function sectionIndexAt(sections, scrollY) {
  let index = 0;
  for (let i = 0; i < sections.length; i++) {
    if (scrollY >= sections[i].top - 2) index = i;
  }
  return index;
}

function isTall(section, viewport) {
  return Boolean(section) && section.height > viewport + 2;
}

/** True while the viewport is still scrolling natively inside a tall section. */
function tallSectionInterior(section, direction, scrollY, viewport) {
  if (!section || !isTall(section, viewport)) return false;
  return direction > 0
    ? scrollY + viewport < section.top + section.height - 2
    : scrollY > section.top + 2;
}

function ignoredTarget(target) {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest(
    "dialog[open], .deck-reveal[open], .lgmobius-gp-view, .lgmobius-dc-carousel, " +
    "input, textarea, select, [contenteditable='true'], [data-home-snap-ignore]",
  ));
}

/** Overlays keep the page still instead of letting native scrolling drift it. */
function overlayTarget(target) {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest("dialog[open], .deck-reveal[open], .lgmobius-gp-view"));
}

const SCROLL_KEYS = new Set(["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"]);

function spaceActivatesTarget(target) {
  return target instanceof Element && Boolean(target.closest("button, summary, [role='button']"));
}

function scrollableAncestor(target, direction) {
  let element = target instanceof Element ? target : null;
  while (element && element !== document.body && element !== document.documentElement) {
    const style = getComputedStyle(element);
    const scrollableY = /(auto|scroll|overlay)/.test(style.overflowY);
    if (scrollableY && element.scrollHeight > element.clientHeight + 1) {
      if (direction > 0 ? element.scrollTop + element.clientHeight < element.scrollHeight - 1 : element.scrollTop > 1) {
        return true;
      }
    }
    const scrollableX = /(auto|scroll|overlay)/.test(style.overflowX);
    if (scrollableX && element.scrollWidth > element.clientWidth + 1) {
      if (element.matches(".lgmobius-dc-carousel, [data-horizontal-scroll]")) return true;
    }
    element = element.parentElement;
  }
  return false;
}

export default function HomeSections({ hero, deck }) {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const animation = { frame: 0 };
    const wheel = { locked: false, lastAt: 0, timer: 0 };
    const touch = {
      id: null, startX: 0, startY: 0, lastY: 0, lastT: 0, dx: 0, dy: 0,
      tracking: false, ignored: false, blockOnly: false, index: 0, velocity: 0,
    };
    let indexRef = 0;
    let scrollFrame = 0;

    const sections = () => readSections(root);
    const publish = (index) => {
      indexRef = index;
      root.dataset.activeSection = String(index);
    };

    const cancelScrollAnimation = () => {
      if (animation.frame) cancelAnimationFrame(animation.frame);
      animation.frame = 0;
    };

    const realignIfIdle = () => {
      if (animation.frame || touch.tracking) return;
      const list = sections();
      if (!list.length) return;
      const current = sectionIndexAt(list, window.scrollY);
      const section = list[current];
      if (isTall(section, window.innerHeight)) return;
      if (Math.abs(window.scrollY - section.top) > 1) window.scrollTo(0, section.top);
      publish(current);
    };

    const scheduleUnlock = () => {
      clearTimeout(wheel.timer);
      const delay = Math.max(0, QUIET_MS - (performance.now() - wheel.lastAt));
      wheel.timer = window.setTimeout(() => {
        wheel.timer = 0;
        if (animation.frame) return;
        wheel.locked = false;
        realignIfIdle();
      }, delay);
    };

    const goTo = (rawIndex, { bottom = false } = {}) => {
      const list = sections();
      if (!list.length) return;
      const index = clamp(rawIndex, 0, list.length - 1);
      const targetFor = () => {
        const current = sections();
        if (!current.length) return window.scrollY;
        if (bottom) return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        return current[Math.min(index, current.length - 1)].top;
      };
      const start = window.scrollY;
      const initialTarget = targetFor();
      publish(index);
      cancelScrollAnimation();
      if (reducedMotion() || Math.abs(initialTarget - start) < 1) {
        window.scrollTo(0, initialTarget);
        scheduleUnlock();
        return;
      }
      const duration = clamp(Math.abs(initialTarget - start) * 0.82, MIN_SCROLL_MS, MAX_SCROLL_MS);
      const startedAt = performance.now();
      const step = (now) => {
        const progress = clamp((now - startedAt) / duration, 0, 1);
        const target = targetFor();
        window.scrollTo(0, start + (target - start) * easeInOutCubic(progress));
        if (progress < 1) {
          animation.frame = requestAnimationFrame(step);
        } else {
          window.scrollTo(0, target);
          animation.frame = 0;
          scheduleUnlock();
        }
      };
      animation.frame = requestAnimationFrame(step);
    };

    const syncFromScroll = () => {
      if (animation.frame) return;
      const list = sections();
      if (!list.length) return;
      publish(sectionIndexAt(list, window.scrollY));
    };

    const onScroll = () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        syncFromScroll();
      });
    };

    const onWheel = (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return;
      const direction = event.deltaY > 0 ? 1 : -1;
      if (ignoredTarget(event.target)) {
        if (overlayTarget(event.target) && !scrollableAncestor(event.target, direction)) {
          event.preventDefault();
        }
        return;
      }
      if (scrollableAncestor(event.target, direction)) return;

      const list = sections();
      if (!list.length) return;
      const viewport = window.innerHeight;
      const active = animation.frame ? indexRef : sectionIndexAt(list, window.scrollY);
      if (!animation.frame && tallSectionInterior(list[active], direction, window.scrollY, viewport)) return;

      event.preventDefault();
      const next = active + direction;
      if (next < 0 || next >= list.length) return;

      const now = performance.now();
      if (wheel.locked) {
        wheel.lastAt = now;
        scheduleUnlock();
        return;
      }
      if (animation.frame) return;
      wheel.locked = true;
      wheel.lastAt = now;
      goTo(next);
      scheduleUnlock();
    };

    const onKeyDown = (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
      const key = event.key;
      const isSpace = key === " " || event.code === "Space";
      if (ignoredTarget(event.target)) {
        if (overlayTarget(event.target) && !event.defaultPrevented && SCROLL_KEYS.has(key)) {
          event.preventDefault();
        }
        return;
      }
      if (isSpace && spaceActivatesTarget(event.target)) return;
      let targetIndex;
      if (key === "ArrowDown" || key === "PageDown") targetIndex = indexRef + 1;
      else if (key === "ArrowUp" || key === "PageUp") targetIndex = indexRef - 1;
      else if (key === "Home") targetIndex = 0;
      else if (key === "End") targetIndex = 9999;
      else if (key === " " || event.code === "Space") targetIndex = indexRef + (event.shiftKey ? -1 : 1);
      else return;

      const list = sections();
      if (!list.length) return;
      const viewport = window.innerHeight;

      if (key === "Home" || key === "End") {
        event.preventDefault();
        const index = key === "Home" ? 0 : list.length - 1;
        goTo(index, { bottom: key === "End" });
        return;
      }

      const clamped = clamp(targetIndex, 0, list.length - 1);
      if (clamped === indexRef) {
        event.preventDefault();
        return;
      }
      const direction = clamped > indexRef ? 1 : -1;
      if (tallSectionInterior(list[indexRef], direction, window.scrollY, viewport)) return;
      event.preventDefault();
      goTo(clamped);
    };

    const onTouchStart = (event) => {
      if (event.touches.length !== 1 || animation.frame) return;
      const target = event.target;
      const blockOnly = overlayTarget(target);
      if (ignoredTarget(target) && !blockOnly) return;
      const list = sections();
      if (!list.length) return;
      const current = blockOnly ? clamp(indexRef, 0, list.length - 1) : sectionIndexAt(list, window.scrollY);
      const point = event.touches[0];
      Object.assign(touch, {
        id: point.identifier,
        startX: point.clientX,
        startY: point.clientY,
        lastY: point.clientY,
        lastT: performance.now(),
        dx: 0,
        dy: 0,
        tracking: false,
        ignored: false,
        blockOnly,
        index: current,
        velocity: 0,
      });
    };

    const onTouchMove = (event) => {
      if (touch.id == null || touch.ignored) return;
      const point = [...event.touches].find((item) => item.identifier === touch.id);
      if (!point) return;
      const dx = point.clientX - touch.startX;
      const dy = point.clientY - touch.startY;
      touch.dx = dx;
      touch.dy = dy;
      if (!touch.tracking) {
        if (Math.abs(dx) < TOUCH_SLOP && Math.abs(dy) < TOUCH_SLOP) return;
        if (Math.abs(dx) > Math.abs(dy)) {
          touch.ignored = true;
          return;
        }
        if (touch.blockOnly) {
          touch.tracking = true;
          event.preventDefault();
          return;
        }
        const pageDirection = dy < 0 ? 1 : -1;
        if (scrollableAncestor(event.target, pageDirection)) {
          touch.ignored = true;
          return;
        }
        const list = sections();
        const section = list[Math.min(touch.index, list.length - 1)];
        if (tallSectionInterior(section, pageDirection, window.scrollY, window.innerHeight)) {
          touch.ignored = true;
          return;
        }
        touch.tracking = true;
      }
      event.preventDefault();
      if (touch.blockOnly) return;
      const now = performance.now();
      touch.velocity = (point.clientY - touch.lastY) / Math.max(1, now - touch.lastT);
      touch.lastY = point.clientY;
      touch.lastT = now;
    };

    const endTouch = (cancelled) => (event) => {
      if (touch.id == null) return;
      const state = { ...touch };
      touch.id = null;
      touch.tracking = false;
      touch.blockOnly = false;
      if (cancelled || !state.tracking || state.blockOnly) return;
      const flicked = Math.abs(state.dy) >= TOUCH_FLICK_DISTANCE && Math.abs(state.velocity) > TOUCH_VELOCITY;
      if (Math.abs(state.dy) > TOUCH_DISTANCE || flicked) {
        const list = sections();
        if (!list.length) return;
        const direction = state.dy < 0 ? 1 : -1;
        const next = state.index + direction;
        if (next < 0 || next >= list.length) return;
        goTo(next);
      }
    };
    const onTouchEnd = endTouch(false);
    const onTouchCancel = endTouch(true);

    // Align a restored or initial position to the nearest section without animating.
    const initial = sections();
    if (initial.length) {
      let nearest = 0;
      let distance = Infinity;
      initial.forEach((section, i) => {
        const delta = Math.abs(section.top - window.scrollY);
        if (delta < distance) { distance = delta; nearest = i; }
      });
      publish(nearest);
      if (distance > 1) window.scrollTo(0, initial[nearest].top);
    }

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchCancel, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", realignIfIdle);

    return () => {
      cancelScrollAnimation();
      if (scrollFrame) cancelAnimationFrame(scrollFrame);
      clearTimeout(wheel.timer);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchCancel);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", realignIfIdle);
    };
  }, []);

  return (
    <div ref={rootRef} className="home-sections" data-home-sections>
      <section className="home-section home-section--hero" data-home-section="hero" aria-label="Intro">
        {hero}
      </section>
      <section className="home-section home-section--deck" data-home-section="deck" aria-label="Investigation Deck">
        {deck}
      </section>
    </div>
  );
}
