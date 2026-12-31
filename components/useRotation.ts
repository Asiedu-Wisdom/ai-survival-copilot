"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { initialRotation, isMoving, isRunning, onScreen, rotate } from "./rotation";

export { rotate, initialRotation, isMoving, isRunning, onScreen } from "./rotation";

/**
 * Shared by the landing hero and the story card. There is no setInterval: the caller's clock (a CSS
 * progress bar, or a video) calls `next()` when it ends, and pauses itself while `running` is false,
 * so the bar and the item never drift apart.
 *
 * `running` is false while the tab is hidden, it is held down (phones), or the person pressed Pause.
 * With `pauseOffScreen` (the story card) it is also false while no part of it is on screen; without
 * it (the hero) scrolling never pauses it. The mouse resting on it never pauses
 * it, and a mouse click on a name or a dot shows that item and carries on. Keyboard focus entering
 * from outside (:focus-visible, so a mouse click doesn't count) stops it until Play. With reduced
 * motion or data saver it never moves by itself.
 */
export function useRotation<T extends HTMLElement = HTMLElement>(count: number, { pauseOffScreen }: { pauseOffScreen: boolean }) {
  // An item that pauses off screen isn't "on screen" until the first IntersectionObserver report,
  // so nothing starts below the fold.
  const [state, dispatch] = useReducer(rotate, count, (n) => ({ ...initialRotation(n), visible: onScreen(pauseOffScreen) }));
  const [ready, setReady] = useState(false); // nothing runs before the page is interactive
  const ref = useRef<T>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    if (reduce || saveData) dispatch({ type: "auto", on: false });
    setReady(true);

    const onVisibility = () => dispatch({ type: "tabHidden", on: document.visibilityState === "hidden" });
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);

    let io: IntersectionObserver | undefined;
    if (pauseOffScreen && ref.current && "IntersectionObserver" in window) {
      io = new IntersectionObserver(([e]) => dispatch({ type: "visible", on: onScreen(true, e) }), { threshold: 0 });
      io.observe(ref.current);
    } else dispatch({ type: "visible", on: true });
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      io?.disconnect();
    };
  }, [pauseOffScreen]);

  const next = useCallback(() => dispatch({ type: "next" }), []);
  const prev = useCallback(() => dispatch({ type: "prev" }), []);
  const go = useCallback((index: number) => dispatch({ type: "go", index }), []);
  const hold = useCallback((on: boolean) => dispatch({ type: "hold", on }), []);
  const moving = isMoving(state);
  const toggle = useCallback(() => dispatch({ type: moving ? "pause" : "play" }), [moving]);

  /** Spread on the carousel region. */
  const regionProps = {
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      const fromOutside = !(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget));
      let keyboard = true;
      try { keyboard = (e.target as Element).matches(":focus-visible"); } catch { /* old browser: assume keyboard */ }
      if (fromOutside && keyboard) dispatch({ type: "keyboardFocus" });
    },
  };

  return {
    index: state.index,
    /** Not stopped by the person: the button offers Pause. */
    moving,
    /** May move by itself (false with reduced motion or data saver, until Play). */
    auto: state.auto,
    /** The clock may run right now. */
    running: ready && isRunning(state),
    ready,
    next, prev, go, hold, toggle,
    ref,
    regionProps,
  };
}
