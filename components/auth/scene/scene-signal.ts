import type { Reaction } from "./auth-scene";

/** How the account forms talk to Abii in the brand panel beside them. */
export type SceneSignal = { hidden: boolean; reaction: { mood: Reaction; id: number } | null };

let signal: SceneSignal = { hidden: false, reaction: null };
let count = 0;
const listeners = new Set<() => void>();
const publish = (next: SceneSignal) => {
  signal = next;
  listeners.forEach((listener) => listener());
};

export const authScene = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  read: () => signal,
  /** Abii closes its eyes while a hidden password is being typed. */
  hide(hidden: boolean) {
    if (hidden !== signal.hidden) publish({ ...signal, hidden });
  },
  react(mood: Reaction) {
    publish({ ...signal, reaction: { mood, id: (count += 1) } });
  },
};
