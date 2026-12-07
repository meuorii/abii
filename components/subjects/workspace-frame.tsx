
"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AbiiPageHero } from "@/components/ui/abii-page-hero";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { watchDashboardArtwork } from "@/components/dashboard/dashboard-artwork";
import { workspaceClass } from "./workspace-layout";

export function WorkspaceFrame({ eyebrow, lead, accent, suffix = "", description, navigation, skeleton, children }: {
  eyebrow: string;
  lead: string;
  accent: string;
  suffix?: string;
  description: string;
  navigation?: ReactNode;
  skeleton: ReactNode;
  children: ReactNode;
}) {
  const hero = useRef<HTMLDivElement>(null);
  const [artwork, setArtwork] = useState<"pending" | "ready" | "failed">("pending");
  useLayoutEffect(() => {
    let settled = false;
    const timeout = window.setTimeout(() => finish("failed"), 2200);
    function finish(status: "ready" | "failed") {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      setArtwork(status);
    }
    const cleanup = watchDashboardArtwork(hero.current?.querySelector("img") ?? null, finish);
    return () => { cleanup?.(); window.clearTimeout(timeout); };
  }, []);
  const ready = artwork !== "pending";
  return <div className="relative min-w-0" aria-busy={!ready}>
    {!ready && skeleton}
    <div inert={!ready} aria-hidden={!ready || undefined} className={`${workspaceClass} ${ready ? "" : "invisible absolute inset-x-0 top-0"}`}>
      {navigation}
      <div ref={hero}>
        <ScrollReveal enabled={ready} amount={0.01} rootMargin="0px" preset="card" revealOnFocus>
          <AbiiPageHero variant="subjects" contextualSubjects headingId="subjects-workspace-hero" eyebrow={<p>{eyebrow}</p>}
            title={<h1 className="abii-hero-heading">{lead}<span className="abii-hero-emphasis">{accent}</span>{suffix}</h1>}
            description={<p>{description}</p>} mascotSrc="/dashboard-hero/my-subjects.png" mascotAlt="" priority animateEntrance={false}
            className={artwork === "failed" ? "[&_.abii-page-hero__mascot]:invisible" : ""} />
        </ScrollReveal>
      </div>
      {ready && <div className="@container min-w-0 space-y-5">{children}</div>}
    </div>
  </div>;
}
