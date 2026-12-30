"use client";

import { useEffect, useId, useMemo, useRef } from "react";
import { BADGE_DURATION, badgeFrame, badgeStill, type VectorBadgeId } from "./badge-frames";

type VectorBadgeProps = {
  badgeId: VectorBadgeId;
  /** Locked badges are grey and do not move. */
  locked?: boolean;
  /**
   * "loop" keeps playing; "once" plays when the badge scrolls into view, then rests, and
   * again when its button is hovered; "still" never moves.
   */
  play?: "loop" | "once" | "still";
  /** Change it to replay a "once" badge. */
  replay?: number;
  /** Screen reader text. An empty string marks the badge as decorative. */
  label: string;
  className?: string;
};

export function VectorBadge({ badgeId, locked = false, play = "once", replay = 0, label, className = "" }: VectorBadgeProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  // Several badges share a page, so each one gets its own gradient and clip IDs.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const scope = useMemo(() => (markup: string) => markup.replace(/(id="|url\(#)abii-/g, `$1abii-${uid}-`), [uid]);
  const stillFrame = useMemo(() => ({ __html: scope(badgeFrame(badgeId, badgeStill(badgeId))) }), [badgeId, scope]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const still = badgeStill(badgeId);
    const show = (t: number) => {
      svg.innerHTML = scope(badgeFrame(badgeId, t));
    };
    if (locked || play === "still" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      show(still);
      return;
    }

    let frame = 0;
    let start: number | null = null;
    let finished = false;
    let drawn = 0;
    const draw = (now: number) => {
      start ??= now;
      const elapsed = (now - start) / 1000;
      if (play === "once" && elapsed >= BADGE_DURATION) {
        finished = true;
        show(BADGE_DURATION - 0.01);
        return;
      }
      // 30 frames a second is enough here and keeps a page full of looping badges light.
      if (now - drawn >= 32) {
        drawn = now;
        show(elapsed % BADGE_DURATION);
      }
      frame = requestAnimationFrame(draw);
    };

    // Nothing moves while the badge is off screen.
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting && !finished) {
        start = null;
        frame = requestAnimationFrame(draw);
      }
    }, { threshold: 0.2 });
    observer.observe(svg);
    const host = play === "once" ? svg.closest("button, a") : null;
    const replayOnHover = (event: Event) => {
      // Not while the first play is still running, so it does not stutter.
      if (!finished || (event as PointerEvent).pointerType !== "mouse") return;
      finished = false;
      start = null;
      frame = requestAnimationFrame(draw);
    };
    host?.addEventListener("pointerenter", replayOnHover);
    return () => {
      host?.removeEventListener("pointerenter", replayOnHover);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [badgeId, locked, play, replay, scope]);

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 200 200"
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className={`pointer-events-none ${locked ? "opacity-70 grayscale" : ""} ${className}`}
      dangerouslySetInnerHTML={stillFrame}
    />
  );
}
