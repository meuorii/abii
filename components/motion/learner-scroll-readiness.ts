"use client";

import { useSyncExternalStore } from "react";

const reducedSnapshot = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const subscribeReduced = (listener: () => void) => {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
};
export const prefersReducedMotionNow = reducedSnapshot;
export function useLearnerReducedMotion() {
  return useSyncExternalStore(subscribeReduced, reducedSnapshot, () => false);
}
