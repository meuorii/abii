"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { watchDashboardArtwork } from "@/components/dashboard/dashboard-artwork";
import { useRouter } from "next/navigation";
import { EntranceReady } from "@/components/motion/learner-motion-context";
import { Button } from "@/components/ui/button";
import { reviewSpacing, reviewWorkspace } from "./review-layout";

export function ReviewRetry() {
  const router = useRouter();
  return <Button className={reviewSpacing.primary} onClick={() => router.refresh()}>Try again</Button>;
}

export function ReviewFrame({ hero, navigation, skeleton, onReady, children }: {
  hero: ReactNode; navigation?: ReactNode; skeleton: ReactNode; onReady?: () => void; children: ReactNode;
}) {
  const artwork = useRef<HTMLDivElement>(null);
  const readyCallback = useRef(onReady);
  readyCallback.current = onReady;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 1800);
    const cleanup = watchDashboardArtwork(artwork.current?.querySelector("img") ?? null, () => {
      window.clearTimeout(timer);
      setReady(true);
    });
    return () => { window.clearTimeout(timer); cleanup?.(); };
  }, []);

  useEffect(() => { if (ready) readyCallback.current?.(); }, [ready]);

  return <div className="relative min-w-0" aria-busy={!ready}>
    {!ready && skeleton}
    <div className={`@container/review ${reviewWorkspace} ${ready ? "" : "invisible absolute inset-x-0 top-0"}`} inert={!ready} aria-hidden={!ready || undefined}>
      <EntranceReady ready={ready}>{navigation}</EntranceReady>
      <div ref={artwork}><EntranceReady ready={ready}>{hero}</EntranceReady></div>
      {ready && children}
    </div>
  </div>;
}
