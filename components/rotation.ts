// The rotation logic shared by the landing hero and the story card, as a plain function so the
// tests can run it without React. components/useRotation.ts wraps it in a hook.
//
// What moves it is not a timer here: the hero's progress bar is a CSS animation whose end calls
// "next", and the story card's clip calls "next" when it ends. This only decides which item is
// shown and whether the clock may run.

export interface RotationState {
  index: number;
  count: number;
  /** Stopped by the person: the Pause button, or keyboard focus entering. Only Play clears it. */
  stopped: boolean;
  /** Allowed to move by itself. False with reduced motion or data saver, until Play is pressed. */
  auto: boolean;
  /** Pressed and held (phones). A mouse resting on it never pauses it: most visitors would never see it change. */
  held: boolean;
  /** On screen. Only an item that pauses off screen (the story card) ever sets it to false. */
  visible: boolean;
  /** The browser tab is hidden. */
  tabHidden: boolean;
}

export type RotationAction =
  | { type: "next" }
  | { type: "prev" }
  | { type: "go"; index: number }
  | { type: "pause" }
  | { type: "play" }
  | { type: "keyboardFocus" }
  | { type: "hold"; on: boolean }
  | { type: "visible"; on: boolean }
  | { type: "tabHidden"; on: boolean }
  | { type: "auto"; on: boolean };

export function initialRotation(count: number, auto = true): RotationState {
  return { index: 0, count, stopped: false, auto, held: false, visible: true, tabHidden: false };
}

const wrap = (i: number, n: number) => ((i % n) + n) % n;

export function rotate(s: RotationState, a: RotationAction): RotationState {
  switch (a.type) {
    case "next":
      return { ...s, index: wrap(s.index + 1, s.count) };
    case "prev":
      return { ...s, index: wrap(s.index - 1, s.count) };
    case "go":
      // A click on a name or a dot shows that item, and the rotation carries on from it.
      return { ...s, index: wrap(a.index, s.count) };
    case "pause":
    case "keyboardFocus":
      return s.stopped ? s : { ...s, stopped: true };
    case "play":
      // Pressing Play is consent to move, even with reduced motion or data saver.
      return { ...s, stopped: false, auto: true };
    case "hold":
      return { ...s, held: a.on };
    case "visible":
      return { ...s, visible: a.on };
    case "tabHidden":
      return { ...s, tabHidden: a.on };
    case "auto":
      return { ...s, auto: a.on };
  }
}

/**
 * Whether an item counts as on screen. The hero never pauses off screen: it keeps changing wherever
 * the page is scrolled. The story card plays while any part of it shows, and pauses only once it is
 * completely off screen.
 */
export const onScreen = (pauseOffScreen: boolean, entry?: { isIntersecting: boolean }) => !pauseOffScreen || !!entry?.isIntersecting;

/** The person hasn't stopped it and it may move by itself: the button shows Pause. */
export const isMoving = (s: RotationState) => s.auto && !s.stopped;

/** The clock runs right now: moving, and nothing pauses it for a moment. */
export const isRunning = (s: RotationState) => isMoving(s) && !s.held && s.visible && !s.tabHidden;
