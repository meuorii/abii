"use client";

import { useEffect, useId, useMemo, useRef } from "react";
import { ABII_CLIPS, abiiFrame, type AbiiMood } from "./abii-frames";

// Toast clips start below the card, so their still pose is taken after the pop-up.
const STILL_AT: Partial<Record<AbiiMood, number>> = {
  correct: 1, wrong: 0.8,
  "toast-success": 1.2, "toast-warning": 1, "toast-info": 1.8, "toast-error": 1.8,
};

type AbiiMascotProps = {
  mood?: AbiiMood;
  className?: string;
  /** Crops the art, e.g. to head and body in heroes and modals. */
  viewBox?: string;
  preserveAspectRatio?: string;
  /** Plays the clip's gesture once, then keeps breathing and blinking. */
  settle?: boolean;
  /** Screen reader text. An empty string marks the mascot as decorative. */
  label?: string;
  /** Overrides the clip's own loop setting. */
  loop?: boolean;
  /** Called when a play-once clip (correct, wrong, welcome) finishes. */
  onDone?: () => void;
};

export function AbiiMascot({ mood = "idle", className, viewBox = "0 -40 1254 1254", label, preserveAspectRatio, settle, loop, onDone }: AbiiMascotProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const onDoneRef = useRef(onDone);
  // Several mascots can share a page, so each one gets its own gradient IDs.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const scope = useMemo(() => (markup: string) => markup.replace(/(id="|url\(#)abii-/g, `$1abii-${uid}-`), [uid]);
  // Rendered on the server too, so there is no blank flash before the animation starts.
  const firstFrame = useMemo(() => ({ __html: scope(abiiFrame(mood, 0)) }), [mood, scope]);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const { duration } = ABII_CLIPS[mood];
    const looping = loop ?? ABII_CLIPS[mood].loop;
    let frame = 0;
    let start: number | null = null;

    const draw = (now: number) => {
      start ??= now;
      const elapsed = (now - start) / 1000;
      if (!looping && elapsed >= duration) {
        onDoneRef.current?.();
        return;
      }
      svg.innerHTML = scope(abiiFrame(mood, settle ? elapsed : elapsed % duration));
      frame = requestAnimationFrame(draw);
    };

    // People who asked for reduced motion get one still pose that reads like the clip.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      svg.innerHTML = scope(abiiFrame(mood, STILL_AT[mood] ?? 0));
      if (!looping) onDoneRef.current?.();
      return;
    }

    // Looping clips rest while scrolled out of view.
    if (looping && typeof IntersectionObserver !== "undefined") {
      const observer = new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(frame);
        if (entry.isIntersecting) frame = requestAnimationFrame(draw);
      });
      observer.observe(svg);
      return () => {
        observer.disconnect();
        cancelAnimationFrame(frame);
      };
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [mood, loop, settle, scope]);

  const decorative = label === "";
  return (
    <svg
      ref={svgRef}
      viewBox={viewBox}
      preserveAspectRatio={preserveAspectRatio}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : (label ?? `Abii mascot, ${mood}`)}
      aria-hidden={decorative || undefined}
      className={className}
      dangerouslySetInnerHTML={firstFrame}
    />
  );
}
