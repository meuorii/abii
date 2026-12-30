"use client";

import { useEffect, useId, useMemo, useRef } from "react";
import { ABII_LIMIT, abiiInScene, REACTION_SECONDS, sceneBack, sceneDefs, sceneFront, STILL, type SceneKind } from "./auth-scene";
import { authScene } from "./scene-signal";

const FRAME_MS = 1000 / 30;

/** `tall` leaves room for wall decor on desktop; `short` is the phone and tablet header. */
const FRAMES = {
  tall: { viewBox: "0 -70 390 376", preserveAspectRatio: "xMidYMid meet" },
  short: { viewBox: "0 20 390 280", preserveAspectRatio: "xMidYMax meet" },
} as const;

function SceneSvg({ kind, frame }: { kind: SceneKind; frame: keyof typeof FRAMES }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const abiiRef = useRef<SVGGElement>(null);
  // Two sizes of the scene share a page, so each one gets its own gradient IDs.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const scope = useMemo(() => (markup: string) => markup.replace(/(id="|url\(#)abii-/g, `$1abii-${uid}-`), [uid]);
  // Rendered on the server too, so there is no blank panel before the animation starts.
  const art = useMemo(() => ({
    defs: { __html: scope(`${sceneDefs}<clipPath id="abii-limit"><rect x="-800" y="-900" width="1990" height="${900 + ABII_LIMIT}"/></clipPath>`) },
    back: { __html: scope(sceneBack(kind)) },
    abii: { __html: scope(abiiInScene(kind, STILL[kind])) },
    front: { __html: sceneFront(kind) },
  }), [kind, scope]);

  useEffect(() => {
    const svg = svgRef.current;
    const abii = abiiRef.current;
    if (!svg || !abii) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let request = 0;
    let previous: number | null = null;
    let visible = false;
    // Starting from the still pose means nothing jumps when the loop takes over.
    let seconds = STILL[kind];
    let reactionId = authScene.read().reaction?.id ?? 0;
    let reactedAt = -Infinity;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let drawn = "";

    const draw = () => {
      const { hidden, reaction } = authScene.read();
      const reduced = motion.matches;
      const since = seconds - reactedAt;
      const reacting = reaction && since < REACTION_SECONDS[reaction.mood] ? { mood: reaction.mood, since: reduced ? 0.4 : since } : undefined;
      const markup = scope(abiiInScene(kind, reduced ? STILL[kind] : seconds, { hidden, reaction: reacting }));
      if (markup !== drawn) abii.innerHTML = drawn = markup;
    };
    const tick = (now: number) => {
      previous ??= now;
      if (now - previous >= FRAME_MS - 2) {
        // A tab that was away resumes where it left off.
        seconds += Math.min(now - previous, 100) / 1000;
        previous = now;
        draw();
      }
      request = requestAnimationFrame(tick);
    };
    const run = () => {
      cancelAnimationFrame(request);
      previous = null;
      if (visible && !motion.matches) request = requestAnimationFrame(tick);
      else draw();
    };
    const unsubscribe = authScene.subscribe(() => {
      const { reaction } = authScene.read();
      if (reaction && reaction.id !== reactionId) {
        reactionId = reaction.id;
        reactedAt = seconds;
        // With reduced motion the face changes once, then goes back.
        clearTimeout(timer);
        if (motion.matches) timer = setTimeout(() => { reactedAt = -Infinity; draw(); }, REACTION_SECONDS[reaction.mood] * 1000);
      }
      draw();
    });
    // Only the size on screen animates; the other one is display: none.
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    observer.observe(svg);
    motion.addEventListener("change", run);
    return () => {
      observer.disconnect();
      unsubscribe();
      motion.removeEventListener("change", run);
      clearTimeout(timer);
      cancelAnimationFrame(request);
    };
  }, [kind, scope]);

  return (
    <svg ref={svgRef} {...FRAMES[frame]} overflow="visible" className={`auth-scene-svg auth-scene-${frame}`}>
      <defs dangerouslySetInnerHTML={art.defs} />
      <g dangerouslySetInnerHTML={art.back} />
      <g clipPath={`url(#abii-${uid}-limit)`}>
        <g ref={abiiRef} dangerouslySetInnerHTML={art.abii} />
      </g>
      <g dangerouslySetInnerHTML={art.front} />
    </svg>
  );
}

export function AuthSceneArt({ kind }: { kind: SceneKind }) {
  return (
    <div className="auth-scene" aria-hidden="true">
      <SceneSvg kind={kind} frame="tall" />
      <SceneSvg kind={kind} frame="short" />
    </div>
  );
}
