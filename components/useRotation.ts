"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { initialRotation, isMoving, isRunning, rotate } from "./rotation";

export { rotate, initialRotation, isMoving, isRunning } from "./rotation";

/**
 * Shared by the landing hero and the story card. There is no setInterval: the caller's clock (a CSS
 * progress bar, or a video) calls `next()` when it ends, and pauses itself while `running` is false,
 * so the bar and the item never drift apart.
 *
 * `running` is false while the mouse is over the region, less than `minVisible` of it (half by
 * default) is on screen, the tab
 * is hidden, it is held down, or the person pressed Pause. Keyboard focus entering from outside
 * stops it until Play. With reduced motion or data saver it never moves by itself.
 */
export function useRotation<T extends HTMLElement = HTMLElement>(count: number, minVisible = 0.5) {
  // Not "on screen" until the first IntersectionObserver report, so nothing starts below the fold.
  const [state, dispatch] = useReducer(rotate, count, (n) => ({ ...initialRotation(n), visible: false }));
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
    if (ref.current && "IntersectionObserver" in window) {
      io = new IntersectionObserver(([e]) => dispatch({ type: "visible", on: e.intersectionRatio >= minVisible }), { threshold: [0, minVisible, 1] });
      io.observe(ref.current);
    } else dispatch({ type: "visible", on: true });
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      io?.disconnect();
    };
  }, [minVisible]);

  const next = useCallback(() => dispatch({ type: "next" }), []);
  const prev = useCallback(() => dispatch({ type: "prev" }), []);
  const go = useCallback((index: number) => dispatch({ type: "go", index }), []);
  const hold = useCallback((on: boolean) => dispatch({ type: "hold", on }), []);
  const moving = isMoving(state);
  const toggle = useCallback(() => dispatch({ type: moving ? "pause" : "play" }), [moving]);

  /** Spread on the carousel region. */
  const regionProps = {
    onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType === "mouse") dispatch({ type: "hover", on: true }); },
    onPointerLeave: (e: React.PointerEvent) => { if (e.pointerType === "mouse") dispatch({ type: "hover", on: false }); },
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
