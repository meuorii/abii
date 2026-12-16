"use client";

import { m, useAnimationControls, useReducedMotion, type HTMLMotionProps } from "motion/react";
import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useScrollRoot } from "./scroll-root-context";
import { LearnerRouteContext } from "./learner-motion-context";
import { collectionDelay, intersectsViewport, learnerEntranceDelay, learnerMotion } from "./learner-motion-policy";
import { prefersReducedMotionNow, useLearnerReducedMotion } from "./learner-scroll-readiness";
import { useEntranceReady } from "./learner-motion-context";

type ObserverPool = { observer: IntersectionObserver; callbacks: Map<Element, Set<() => void>> };
const observerPools = new Map<Element | null, Map<string, ObserverPool>>();

function removePoolIfCurrent(root: Element | null, pools: Map<string, ObserverPool>, configKey: string, pool: ObserverPool) {
  if (observerPools.get(root) !== pools || pools.get(configKey) !== pool) return;
  pools.delete(configKey);
  if (pools.size === 0 && observerPools.get(root) === pools) observerPools.delete(root);
}

export function observeOnce(element: Element, root: Element | null, threshold: number, rootMargin: string, onVisible: () => void) {
  let pools = observerPools.get(root);
  if (!pools) {
    pools = new Map();
    observerPools.set(root, pools);
  }
  const configKey = `${threshold}|${rootMargin}`;
  let pool = pools.get(configKey);
  if (!pool) {
    const callbacks = new Map<Element, Set<() => void>>();
    const poolReference: { pool?: ObserverPool } = {};
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || entry.intersectionRatio < threshold) continue;
        const callbacksForTarget = callbacks.get(entry.target);
        if (!callbacksForTarget) continue;
        callbacks.delete(entry.target);
        observer.unobserve(entry.target);
        for (const callback of callbacksForTarget) callback();
      }
      if (callbacks.size === 0) {
        observer.disconnect();
        const registeredPool = poolReference.pool;
        if (registeredPool) removePoolIfCurrent(root, pools, configKey, registeredPool);
      }
    }, { root, threshold, rootMargin });
    pool = { observer, callbacks };
    poolReference.pool = pool;
    pools.set(configKey, pool);
  }

  const currentPool = pool;
  const callbacksForTarget = currentPool.callbacks.get(element) ?? new Set<() => void>();
  callbacksForTarget.add(onVisible);
  currentPool.callbacks.set(element, callbacksForTarget);
  try {
    currentPool.observer.observe(element);
  } catch (error) {
    callbacksForTarget.delete(onVisible);
    if (callbacksForTarget.size === 0) currentPool.callbacks.delete(element);
    if (currentPool.callbacks.size === 0) {
      currentPool.observer.disconnect();
      removePoolIfCurrent(root, pools, configKey, currentPool);
    }
    throw error;
  }
  return () => {
    callbacksForTarget.delete(onVisible);
    if (callbacksForTarget.size === 0) {
      currentPool.callbacks.delete(element);
      currentPool.observer.unobserve(element);
    }
    if (currentPool.callbacks.size === 0) {
      currentPool.observer.disconnect();
      removePoolIfCurrent(root, pools!, configKey, currentPool);
    }
  };
}

function resolveMargin(value: string, reference: number) {
  if (value.endsWith("%")) return (Number.parseFloat(value) / 100) * reference;
  return Number.parseFloat(value) || 0;
}

function getEffectiveRootBounds(rootBounds: DOMRect, rootMargin: string) {
  const parts = rootMargin.trim().split(/\s+/);
  const [topValue, rightValue, bottomValue, leftValue] = parts.length === 1
    ? [parts[0], parts[0], parts[0], parts[0]]
    : parts.length === 2
      ? [parts[0], parts[1], parts[0], parts[1]]
      : parts.length === 3
        ? [parts[0], parts[1], parts[2], parts[1]]
        : parts;
  const width = rootBounds.right - rootBounds.left;
  const height = rootBounds.bottom - rootBounds.top;
  return {
    top: rootBounds.top - resolveMargin(topValue ?? "0px", width),
    right: rootBounds.right + resolveMargin(rightValue ?? "0px", width),
    bottom: rootBounds.bottom + resolveMargin(bottomValue ?? "0px", width),
    left: rootBounds.left - resolveMargin(leftValue ?? "0px", width),
    height,
  };
}

const revealEase = [0.22, 1, 0.36, 1] as const;
const scrollRootMargin = "0px 0px -10% 0px";

type RevealSettings = { textDuration: number; cardDuration: number; staggerDuration: number; stagger: number; baseDelay: number; distance: number; innerDuration: number; innerDistance: number; ease: readonly [number, number, number, number] };
const RevealSettingsContext = createContext<RevealSettings | null>(null);

export function RevealSettingsProvider({ settings, children }: { settings: RevealSettings; children: ReactNode }) {
  return <RevealSettingsContext.Provider value={settings}>{children}</RevealSettingsContext.Provider>;
}

export const editorialAdminRevealSettings: RevealSettings = { textDuration: 1.05, cardDuration: 1.2, staggerDuration: 1.1, stagger: 0.18, baseDelay: 0.08, distance: 24, innerDuration: 0.8, innerDistance: 8, ease: [0.33, 1, 0.68, 1] };

function useReveal(ref: React.RefObject<HTMLElement | null>, amount: number, distance: number, duration: number, delay: number, rootMargin = scrollRootMargin, fade = true, enabled = true, preserveShownOnReconfigure = false, kind: "card" | "heading" = "card") {
  const rootRef = useScrollRoot();
  const route = useContext(LearnerRouteContext);
  const contentReady = useEntranceReady();
  const systemReduced = useReducedMotion();
  const learnerReduced = useLearnerReducedMotion();
  const reduceMotion = route !== null ? learnerReduced : systemReduced;
  const settings = useContext(RevealSettingsContext);
  const controls = useAnimationControls();
  const hasRevealed = useRef(false);
  const entrance = useRef<Animation | null>(null);
  const revealedRoute = useRef(route);

  useLayoutEffect(() => {
    if (route !== revealedRoute.current) {
      revealedRoute.current = route;
      hasRevealed.current = false;
    }
    const element = ref.current;
    const show = () => controls.set({ opacity: 1, y: 0 });
    if (route !== null) {
      if (reduceMotion || prefersReducedMotionNow()) { hasRevealed.current = true; entrance.current?.cancel(); return; }
      if (hasRevealed.current) return;
      if (!enabled || !contentReady || !element) return;
      // Keep the underlying element in its normal, visible state. A failed,
      // cancelled or unsupported animation then automatically falls back to it.
      if (typeof element.animate !== "function") { hasRevealed.current = true; return; }
      const root = rootRef?.current ?? element.closest("main[data-authenticated-motion]");
      const viewport = root?.getBoundingClientRect() ?? { top: 0, bottom: window.innerHeight, left: 0, right: window.innerWidth };
      const bounds = element.getBoundingClientRect();
      const initiallyVisible = intersectsViewport(bounds, viewport);
      const motion = initiallyVisible ? learnerMotion[kind] : learnerMotion.viewport;
      let active = true;
      const enter = () => {
        if (!active || hasRevealed.current) return;
        hasRevealed.current = true;
        try {
          entrance.current = element.animate(
            [{ ...(fade ? { opacity: 0 } : {}), transform: `translateY(${motion.distance}px)` },
              { ...(fade ? { opacity: 1 } : {}), transform: "translateY(0)" }],
            { duration: motion.duration * 1000, delay: learnerEntranceDelay(delay) * 1000,
              easing: "cubic-bezier(0.22,1,0.36,1)", fill: "backwards" },
          );
        } catch { /* The normal element remains visible. */ }
      };
      let stop: (() => void) | undefined;
      try {
        if (initiallyVisible) enter();
        else if (typeof IntersectionObserver !== "undefined") stop = observeOnce(element, root, 0, "0px", enter);
      } catch {
        hasRevealed.current = true;
      }
      return () => {
        active = false;
        stop?.();
        const animation = entrance.current;
        if (animation && animation.playState !== "finished") hasRevealed.current = false;
        animation?.cancel();
        entrance.current = null;
      };
    }
    // Admin and public consumers retain their existing timing and thresholds.
    if (!enabled && !reduceMotion) { controls.set(fade ? { opacity: 0, y: distance } : { y: distance }); return; }
    if (preserveShownOnReconfigure && hasRevealed.current) { show(); return; }
    if (!element || reduceMotion || typeof IntersectionObserver === "undefined") { hasRevealed.current = true; show(); return; }
    const root = rootRef?.current ?? null;
    const rootBounds = root?.getBoundingClientRect() ?? { top: 0, right: window.innerWidth, bottom: window.innerHeight, left: 0 };
    const viewport = getEffectiveRootBounds(rootBounds as DOMRect, rootMargin);
    const bounds = element.getBoundingClientRect();
    const threshold = bounds.height > viewport.height * 0.85 ? Math.min(amount, 0.08) : amount;
    const ratio = Math.max(0, Math.min(bounds.bottom, viewport.bottom) - Math.max(bounds.top, viewport.top)) *
      Math.max(0, Math.min(bounds.right, viewport.right) - Math.max(bounds.left, viewport.left)) / Math.max(1, bounds.height * bounds.width);
    const enter = () => {
      hasRevealed.current = true;
      void controls.start({ ...(fade ? { opacity: 1 } : {}), y: 0, transition: { duration, delay, ease: settings?.ease ?? revealEase } });
    };
    controls.set(fade ? { opacity: 0, y: distance } : { y: distance });
    if (ratio >= threshold) { enter(); return; }
    try { return observeOnce(element, root, threshold, rootMargin, enter); }
    catch { hasRevealed.current = true; show(); }
  }, [amount, contentReady, controls, delay, distance, duration, enabled, fade, kind, preserveShownOnReconfigure, reduceMotion, ref, rootMargin, rootRef, route, settings]);

  return { controls, revealFocused: () => {
    if (route !== null) { revealedRoute.current = route; hasRevealed.current = true; entrance.current?.cancel(); return; }
    if (hasRevealed.current) return;
    controls.set({ opacity: 1, y: 0 });
  } };
}

type RevealPreset = "text" | "button" | "card" | "image" | "inner";
const revealPresets: Record<RevealPreset, { distance: number; duration: number }> = {
  text: { distance: 18, duration: 0.78 },
  button: { distance: 14, duration: 0.72 },
  card: { distance: 18, duration: 0.84 },
  image: { distance: 18, duration: 0.88 },
  inner: { distance: 8, duration: 0.8 },
};

type RevealProps = HTMLMotionProps<"div"> & {
  children: ReactNode;
  amount?: number;
  delay?: number;
  distance?: number;
  className?: string;
  preset?: RevealPreset;
  rootMargin?: string;
  revealOnFocus?: boolean;
  enabled?: boolean;
  ownership?: "surface" | "layout";
  sharedTriggerRef?: React.RefObject<HTMLElement | null>;
  sharedTriggerBreakpoint?: number;
  sharedTriggerActive?: boolean;
};

export function ScrollReveal({ children, amount = 0.12, delay = 0, distance: revealDistance, className = "", preset = "text", rootMargin, style, revealOnFocus = false, enabled = true, ownership = "surface", sharedTriggerRef, sharedTriggerBreakpoint, sharedTriggerActive, as = "div", ...props }: RevealProps & { as?: "div" | "header" | "article" }) {
  const settings = useContext(RevealSettingsContext);
  const learner = useContext(LearnerRouteContext) !== null;
  const owns = !learner || ownership === "surface";
  const ref = useRef<HTMLDivElement>(null);
  const [useSharedTrigger, setUseSharedTrigger] = useState(() => Boolean(
    sharedTriggerRef && sharedTriggerBreakpoint && typeof window !== "undefined" && window.matchMedia(`(min-width: ${sharedTriggerBreakpoint}px)`).matches,
  ));
  useLayoutEffect(() => {
    if (!sharedTriggerRef || !sharedTriggerBreakpoint) { setUseSharedTrigger(false); return; }
    const media = window.matchMedia(`(min-width: ${sharedTriggerBreakpoint}px)`);
    const update = () => setUseSharedTrigger(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [sharedTriggerBreakpoint, sharedTriggerRef]);
  const duration = settings ? preset === "text" ? settings.textDuration : preset === "card" ? settings.cardDuration : preset === "inner" ? settings.innerDuration : revealPresets[preset].duration : revealPresets[preset].duration;
  const distance = revealDistance ?? (settings ? preset === "inner" ? settings.innerDistance : settings.distance : revealPresets[preset].distance);
  const revealDelay = settings ? preset === "inner" ? settings.baseDelay + Math.min(delay, 0.28) : settings.baseDelay + Math.min(delay * 1.5, 0.36) : delay;
  const triggerRef = (sharedTriggerActive ?? useSharedTrigger) && sharedTriggerRef ? sharedTriggerRef : ref;
  const { controls, revealFocused } = useReveal(triggerRef, amount, distance, duration, revealDelay, rootMargin, preset !== "inner", enabled && owns, Boolean(sharedTriggerRef), preset === "text" ? "heading" : "card");
  const classes = ["abii-motion-reveal", className].filter(Boolean).join(" ");
  const focusProps = revealOnFocus || learner ? { onFocusCapture: (event: React.FocusEvent<HTMLDivElement>) => { props.onFocusCapture?.(event); revealFocused(); } } : {};
  const Element = as === "header" ? m.header : as === "article" ? m.article : m.div;
  if (!owns) {
    return <Element ref={ref} {...props} className={className} style={style} initial={false}>{children}</Element>;
  }
  return <Element ref={ref} {...props} {...focusProps} data-motion-reveal="true" className={classes} style={style} initial={false} animate={controls}>
    {children}
  </Element>;
}

type StaggerState = { stagger: number };
const StaggerContext = createContext<StaggerState>({ stagger: 0.12 });

export function StaggerContainer({ children, stagger, className = "", as = "div", "aria-label": ariaLabel }: {
  children: ReactNode;
  amount?: number;
  stagger?: number;
  className?: string;
  as?: "div" | "ol" | "ul" | "dl" | "section";
  "aria-label"?: string;
}) {
  const settings = useContext(RevealSettingsContext);
  const resolvedStagger = stagger ?? settings?.stagger ?? 0.12;
  const Container = as === "ol" ? m.ol : as === "ul" ? m.ul : as === "dl" ? m.dl : as === "section" ? m.section : m.div;
  return <StaggerContext.Provider value={{ stagger: resolvedStagger }}>
    <Container aria-label={ariaLabel} className={className} initial={false} animate={{ opacity: 1 }}>
      {children}
    </Container>
  </StaggerContext.Provider>;
}

export function StaggerItem({ children, className = "", index = 0, as = "div", layer = "outer", style, preserveShownOnReconfigure = false, ...dataProps }: {
  children: ReactNode;
  className?: string;
  index?: number;
  as?: "div" | "li" | "tr";
  layer?: "outer" | "inner";
  style?: React.CSSProperties;
  revealOnFocus?: boolean;
  exposeTiming?: boolean;
  preserveShownOnReconfigure?: boolean;
  "data-studio-card"?: boolean;
  "data-notification-id"?: string;
  "data-notification-type"?: string;
}) {
  const context = useContext(StaggerContext);
  const settings = useContext(RevealSettingsContext);
  const learner = useContext(LearnerRouteContext) !== null;
  const ref = useRef<HTMLElement>(null);
  const innerOffsets = [0, 0.1, 0.2, 0.28] as const;
  const delay = learner ? collectionDelay(index, context.stagger) : settings ? layer === "inner" ? settings.baseDelay + innerOffsets[index % innerOffsets.length] : settings.baseDelay + Math.min(index * context.stagger, 0.36) : Math.min(index % 3, 2) * context.stagger;
  const { controls, revealFocused } = useReveal(ref, 0.12, layer === "inner" ? settings?.innerDistance ?? 8 : settings?.distance ?? 16, layer === "inner" ? settings?.innerDuration ?? 0.8 : settings?.staggerDuration ?? 0.82, delay, scrollRootMargin, layer !== "inner", true, preserveShownOnReconfigure);
  const Item = as === "li" ? m.li : as === "tr" ? m.tr : m.div;
  const { revealOnFocus = false, exposeTiming = false, onFocusCapture, ...itemProps } = dataProps as typeof dataProps & { revealOnFocus?: boolean; exposeTiming?: boolean; onFocusCapture?: React.FocusEventHandler<HTMLElement> };
  // Keep delays short and bounded. Every item observes its own viewport entry,
  // so a large grid does not launch animations for offscreen cards at once.
  const classes = ["min-w-0", className].filter(Boolean).join(" ");
  const focusProps = revealOnFocus || learner ? { onFocusCapture: (event: React.FocusEvent<HTMLElement>) => { onFocusCapture?.(event); revealFocused(); } } : onFocusCapture ? { onFocusCapture } : {};
  return <Item ref={ref as never} {...itemProps} {...focusProps} data-motion-reveal="true" data-motion-delay-ms={exposeTiming ? Math.round(delay * 1000) : undefined} className={classes} style={style} initial={false} animate={controls}>
    {children}
  </Item>;
}

export function AnimatedCard({ children, className = "", ...props }: RevealProps) {
  return <m.div {...props} className={className} whileHover={{ y: -2 }} whileTap={{ scale: 0.99 }} transition={{ duration: 0.16, ease: "easeOut" }}>{children}</m.div>;
}
