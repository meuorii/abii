type Bounds = { top: number; bottom: number; left: number; right: number };

export const learnerMotion = {
  hero: { duration: 0.45, distance: 12 },
  mascot: { duration: 0.45, distance: 14 },
  heading: { duration: 0.45, distance: 12 },
  card: { duration: 0.45, distance: 14 },
  viewport: { duration: 0.45, distance: 14 },
  question: { duration: 0.18, distance: 4 },
  interaction: { duration: 0.15, distance: 0 },
  stagger: 0.12,
  maxDelay: 0.24,
  ease: [0.22, 1, 0.36, 1] as const,
} as const;

export function learnerEntranceDelay(seconds: number) {
  return Math.max(0, Math.min(seconds, learnerMotion.maxDelay));
}

export function collectionDelay(index: number, stagger: number = learnerMotion.stagger) {
  return learnerEntranceDelay(Math.max(0, index) * stagger);
}

export function intersectsViewport(bounds: Bounds, viewport: Bounds) {
  return bounds.bottom > bounds.top && bounds.right > bounds.left &&
    bounds.bottom > viewport.top && bounds.top < viewport.bottom &&
    bounds.right > viewport.left && bounds.left < viewport.right;
}

