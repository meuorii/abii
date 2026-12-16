"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { watchDashboardArtwork } from "@/components/dashboard/dashboard-artwork";
import { StaggerItem } from "@/components/motion/scroll-reveal";
import { EntranceReady } from "@/components/motion/learner-motion-context";
import { OverallMastery, StudyActivity } from "./progress-analytics";
import { LearningBreakdown, StudyInsights } from "./progress-collections";
import { progressEditorial, progressLayout as layout, progressWorkspace } from "./progress-layout";
import type { ProgressPayload } from "./progress-types";

export type { ProgressPayload } from "./progress-types";

function Panel({ children, id, className = "", index, surface = layout.card }: { children: ReactNode; id: string; className?: string; index: number; surface?: string }) {
  return <StaggerItem index={index} revealOnFocus preserveShownOnReconfigure className={"min-w-0 " + className}>
    <section aria-labelledby={id} className={surface + " h-full"}>{children}</section>
  </StaggerItem>;
}

function SectionHeading({ title, subtitle, id }: { title: string; subtitle: string; id: string }) {
  return <div className="grid min-w-0 gap-1">
    <h2 id={id} className={layout.heading}>{title}</h2>
    <p className={layout.copy}>{subtitle}</p>
  </div>;
}

export function ProgressDashboard({ data, hero, skeleton }: { data: ProgressPayload; hero: ReactNode; skeleton: ReactNode }) {
  const artwork = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 1800);
    const cleanup = watchDashboardArtwork(artwork.current?.querySelector("img") ?? null, () => {
      window.clearTimeout(timer);
      setReady(true);
    });
    return () => { window.clearTimeout(timer); cleanup?.(); };
  }, []);

  return <div className="relative min-w-0" aria-busy={!ready}>
    {!ready && skeleton}
    <div className={"@container/progress " + (!ready ? "invisible absolute inset-x-0 top-0" : "")} inert={!ready} aria-hidden={!ready || undefined}>
      <div className={progressWorkspace}>
        <div ref={artwork}><EntranceReady ready={ready}>{hero}</EntranceReady></div>
        {ready && <>
          <div className={layout.band}>
            <Panel id="learning-overview" index={0} className={layout.overview}>
              <SectionHeading id="learning-overview" title="Learning Overview" subtitle="See how much you've learned over time." />
              <OverallMastery summary={data.summary} />
            </Panel>
            <Panel id="study-activity" index={1} className={layout.activity}>
              <StudyActivity points={data.activity} heading={<SectionHeading id="study-activity" title="Study Activity" subtitle="Your study consistency over time." />} />
            </Panel>
          </div>
          <Panel id="learning-breakdown" index={2} surface={progressEditorial.card}>
            <LearningBreakdown subjects={data.subjects} topics={data.topics} heading={<SectionHeading id="learning-breakdown" title="Learning Breakdown" subtitle="Understand your progress across subjects and topics." />} />
          </Panel>
          <Panel id="study-insights" index={2} surface={progressEditorial.card}>
            <StudyInsights challengingCards={data.challengingCards} lowerAccuracySubjects={data.lowerAccuracySubjects} recentSessions={data.recentSessions} heading={<SectionHeading id="study-insights" title="Study Insights" subtitle="Reflect on your learning and discover what to practice next." />} />
          </Panel>
        </>}
      </div>
    </div>
  </div>;
}
