/*
  A tiny shared signal for the homepage opening, so other parts of the hero
  know when to start their own animation:
    pending   → the opening hasn't decided yet
    playing   → the brush/splash is on screen
    revealing → the page is being revealed (start hero details now)
    skipped   → no opening this time (reduced motion, arrived by link, …)
*/
export type IntroState = "pending" | "playing" | "revealing" | "skipped";

let state: IntroState = "pending";
const listeners = new Set<(s: IntroState) => void>();

export const introSignal = {
  get: () => state,
  set(next: IntroState) {
    state = next;
    listeners.forEach((fn) => fn(next));
  },
  subscribe(fn: (s: IntroState) => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
};
