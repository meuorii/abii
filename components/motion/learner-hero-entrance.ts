"use client";

import { useContext, useLayoutEffect, useRef, type RefObject } from "react";
import { LearnerRouteContext, useEntranceReady } from "./learner-motion-context";
import { useScrollRoot } from "./scroll-root-context";
import { observeOnce } from "./scroll-reveal";
import { intersectsViewport, learnerEntranceDelay, learnerMotion } from "./learner-motion-policy";
import { prefersReducedMotionNow, useLearnerReducedMotion } from "./learner-scroll-readiness";

/** The hero surface stays stable while its copy and artwork enter together. */
export function useLearnerEntrance(ref: RefObject<HTMLElement | null>, identity: string, enabled: boolean, selector?: string | null, stationaryMascot = false) {
  const route = useContext(LearnerRouteContext);
  const ready = useEntranceReady();
  const rootRef = useScrollRoot();
  const reduced = useLearnerReducedMotion();
  const lastIdentity = useRef(`${route}:${identity}`);
  const shown = useRef(false);

  useLayoutEffect(() => {
    const key = `${route}:${identity}`;
    if (key !== lastIdentity.current) {
      lastIdentity.current = key;
      shown.current = false;
    }
    const hero = ref.current;
    if (route === null || !enabled || !ready || !hero || shown.current) return;
    if (reduced || prefersReducedMotionNow() || typeof Element.prototype.animate !== "function") { shown.current = true; return; }
    const animations: Animation[] = [];
    let active = true;
    const enter = () => {
      if (!active || shown.current) return;
      shown.current = true;
      const groups = selector === null ? [hero] : hero.querySelectorAll<HTMLElement>(selector ?? ".abii-page-hero__content, .abii-page-hero__mascot-motion");
      groups.forEach((group, index) => {
        const mascot = group.classList.contains("abii-page-hero__mascot-motion");
        const motion = mascot ? learnerMotion.mascot : learnerMotion.hero;
        const distance = mascot && stationaryMascot ? 0 : motion.distance;
        try {
          animations.push(group.animate(
            [{ opacity: 0, transform: `translateY(${distance}px)` }, { opacity: 1, transform: "translateY(0)" }],
            { duration: motion.duration * 1000, delay: learnerEntranceDelay(index * learnerMotion.stagger) * 1000, easing: "cubic-bezier(0.22,1,0.36,1)", fill: "backwards" },
          ));
        } catch { /* The group remains visible without animation. */ }
      });
    };
    const root = rootRef?.current ?? hero.closest("main[data-authenticated-motion]");
    const viewport = root?.getBoundingClientRect() ?? { top: 0, bottom: window.innerHeight, left: 0, right: window.innerWidth };
    let stop: (() => void) | undefined;
    if (intersectsViewport(hero.getBoundingClientRect(), viewport)) enter();
    else if (typeof IntersectionObserver !== "undefined") {
      try { stop = observeOnce(hero, root, 0, "0px", enter); } catch { /* Fail open. */ }
    }
    return () => {
      active = false;
      stop?.();
      if (animations.some(animation => animation.playState !== "finished")) shown.current = false;
      animations.forEach(animation => animation.cancel());
    };
  }, [enabled, identity, ready, reduced, ref, rootRef, route, selector, stationaryMascot]);
}
