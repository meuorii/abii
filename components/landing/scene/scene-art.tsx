"use client";

import { useEffect, useMemo, useRef } from "react";
import { buildScene, type SceneName } from "./scene-markup";

type SceneArtProps = {
  scene: SceneName;
  className?: string;
  preserveAspectRatio?: string;
  /** Screen reader text. Leave empty for decorative art. */
  label?: string;
  /** Abii follows the cursor over the nearest [data-scene-stage] ancestor, or its parent. */
  interactive?: boolean;
};

const clamp = (value: number) => Math.max(-1, Math.min(1, value));
const HOP_MS = 560;

/** Drives only Abii's data-part groups, so pointer movement never re-renders React or moves the room. */
function followPointer(svg: SVGSVGElement) {
  const stage = svg.closest<HTMLElement>("[data-scene-stage]") ?? svg.parentElement;
  if (!stage || !window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
  // Touch screens have no cursor to follow; a tap still gets a reaction.
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const all = (part: string) => [...svg.querySelectorAll<SVGGElement>(`[data-part="${part}"]`)];
  const parts = Object.fromEntries(["head", "eye", "body", "open", "happy", "wave", "rest"].map((part) => [part, all(part)]));
  const move = (part: string, value: string) => parts[part].forEach((node) => node.setAttribute("transform", value));
  const show = (part: string, visible: boolean) => parts[part].forEach((node) => node.setAttribute("opacity", visible ? "1" : "0"));
  for (const part of ["open", "happy", "wave", "rest"]) parts[part].forEach((node) => { node.style.transition = "opacity 160ms ease-out"; });

  const target = { x: 0, y: 0 };
  const current = { x: 0, y: 0 };
  let hopStart = 0;
  let frame = 0;
  let last = 0;
  let waveTimer = 0;
  let cheering = false;
  let waving = false;

  // One loop eases the gaze and the hop, then stops once Abii has settled.
  const tick = (now: number) => {
    const ease = 1 - Math.exp(-Math.min(64, now - (last || now - 16)) / 110);
    last = now;
    current.x += (target.x - current.x) * ease;
    current.y += (target.y - current.y) * ease;
    move("head", `translate(${(current.x * 14).toFixed(2)} ${(current.y * 8).toFixed(2)}) rotate(${(current.x * 6).toFixed(2)} 630 575)`);
    move("eye", `translate(${(current.x * 10).toFixed(2)} ${(current.y * 8).toFixed(2)})`);
    const progress = hopStart ? Math.min(1, (now - hopStart) / HOP_MS) : 1;
    if (hopStart) move("body", `translate(0 ${(-22 * Math.sin(Math.PI * progress)).toFixed(2)})`);
    if (progress === 1) hopStart = 0;
    const settled = !hopStart && Math.abs(target.x - current.x) < 0.002 && Math.abs(target.y - current.y) < 0.002;
    frame = settled ? 0 : requestAnimationFrame(tick);
    if (settled) last = 0;
  };
  const run = () => { frame ||= requestAnimationFrame(tick); };

  const face = () => {
    const happy = cheering || waving;
    show("open", !happy);
    show("happy", happy);
    show("wave", waving);
    show("rest", !waving);
  };
  const mascotBox = () => svg.querySelector('[data-part="body"]')?.getBoundingClientRect() ?? svg.getBoundingClientRect();
  const onMove = (event: PointerEvent) => {
    const box = svg.getBoundingClientRect();
    const body = mascotBox();
    target.x = clamp((event.clientX - (body.left + body.width / 2)) / (box.width * 0.5));
    target.y = clamp((event.clientY - (body.top + body.height / 3)) / (box.height * 0.5));
    run();
  };
  const onLeave = () => {
    target.x = 0;
    target.y = 0;
    run();
  };
  const onClick = (event: MouseEvent) => {
    // Links, buttons and form fields keep their own behavior.
    if ((event.target as Element).closest("a, button, input, textarea, select, label")) return;
    // Only a tap on Abii counts, not on the room around.
    const body = mascotBox();
    if (event.clientX < body.left || event.clientX > body.right || event.clientY < body.top || event.clientY > body.bottom) return;
    clearTimeout(waveTimer);
    waving = true;
    face();
    hopStart ||= performance.now();
    run();
    waveTimer = window.setTimeout(() => { waving = false; face(); }, 1800);
  };
  const cheerTargets = [...stage.querySelectorAll<HTMLElement>("[data-cheer]")];
  const cheer = () => { cheering = true; face(); };
  const calm = () => { cheering = false; face(); };

  stage.addEventListener("click", onClick);
  if (canHover) {
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerleave", onLeave);
    for (const element of cheerTargets) {
      element.addEventListener("pointerenter", cheer);
      element.addEventListener("pointerleave", calm);
      element.addEventListener("focus", cheer);
      element.addEventListener("blur", calm);
    }
  }
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(waveTimer);
    stage.removeEventListener("click", onClick);
    stage.removeEventListener("pointermove", onMove);
    stage.removeEventListener("pointerleave", onLeave);
    for (const element of cheerTargets) {
      element.removeEventListener("pointerenter", cheer);
      element.removeEventListener("pointerleave", calm);
      element.removeEventListener("focus", cheer);
      element.removeEventListener("blur", calm);
    }
  };
}

export function SceneArt({ scene, className = "", preserveAspectRatio = "xMidYMax slice", label = "", interactive = true }: SceneArtProps) {
  const ref = useRef<SVGSVGElement>(null);
  const { viewBox, markup } = useMemo(() => buildScene(scene), [scene]);
  const html = useMemo(() => ({ __html: markup }), [markup]);

  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const stopFollowing = interactive ? followPointer(svg) : undefined;
    // Ambient loops rest while the scene is off screen.
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      svg.toggleAttribute("data-paused", !entry.isIntersecting);
    });
    observer?.observe(svg);
    return () => {
      observer?.disconnect();
      stopFollowing?.();
    };
  }, [interactive, scene]);

  return (
    <svg
      ref={ref}
      viewBox={viewBox}
      preserveAspectRatio={preserveAspectRatio}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className={`abii-scene ${className}`}
      dangerouslySetInnerHTML={html}
    />
  );
}
