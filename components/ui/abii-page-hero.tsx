"use client";

import Image from "next/image";
import { AbiiMascot } from "@/components/abii/abii-mascot";
import type { AbiiHeroMood } from "@/components/abii/abii-frames";
import { useContext, useRef, useState, type ReactNode } from "react";
import { LearnerRouteContext } from "@/components/motion/learner-motion-context";
import { useLearnerEntrance } from "@/components/motion/learner-hero-entrance";
import { dashboardHeroHeightClass, framedHeroArtStyle, framedHeroLayout, getLearnerHeroMascotFrame, hasFramedHeroArtwork, learnerHeroLayout, learnerHeroMobileArt } from "./learner-hero-layout";

export type AbiiHeroVariant =
  | "dashboard" | "admin" | "admin-overview" | "subjects" | "review"
  | "progress" | "badges" | "settings" | "profile" | "subject-detail"
  | "subject-folder" | "topic-folder" | "topic-detail" | "completion"
  | "review-setup" | "quiz-session" | "notifications";

const headingSizeByVariant: Record<AbiiHeroVariant, "main" | "admin"> = {
  dashboard: "main", admin: "main", "admin-overview": "main", subjects: "main",
  review: "main", progress: "main", badges: "main", settings: "main", profile: "main",
  "subject-detail": "main", "subject-folder": "main", "topic-folder": "main",
  "topic-detail": "main", completion: "main", "review-setup": "main", "quiz-session": "main", notifications: "main",
};

// Heroes listed here show the animated mascot; the rest still show their PNG.
const animatedHeroes: Partial<Record<AbiiHeroVariant, AbiiHeroMood>> = {
  dashboard: "hero-dashboard", review: "hero-review", subjects: "hero-subjects",
  "subject-detail": "hero-subjects", "subject-folder": "hero-subjects",
  "topic-folder": "hero-subjects", "topic-detail": "hero-subjects",
  "review-setup": "hero-review-setup", "quiz-session": "hero-quiz", completion: "hero-complete",
  progress: "hero-progress", badges: "hero-badges", settings: "hero-settings",
  profile: "hero-profile", notifications: "hero-notifications",
};
// Head to about three quarters of the body. The bottom edge is the crop line, so feet never show;
// the sides and top stay open for raised paws and ears.
const animatedHeroClass = "absolute bottom-0 left-1/2 aspect-[100/93] h-full w-auto max-w-none -translate-x-1/2 overflow-visible [clip-path:inset(-50%_-50%_0_-50%)]";

export type AbiiPageHeroProps = {
  variant: AbiiHeroVariant;
  headingId?: string;
  eyebrow?: ReactNode;
  /** Optional compact context row rendered between the eyebrow and primary heading. */
  preTitle?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  metadata?: ReactNode;
  mascotSrc: string;
  mascotAlt: string;
  priority?: boolean;
  animateEntrance?: boolean;
  contextualSubjects?: boolean;
  className?: string;
};

export function AbiiPageHero({
  variant, headingId, eyebrow, preTitle, title, description, metadata,
  mascotSrc, mascotAlt, priority = false, animateEntrance = true, contextualSubjects = false, className = "",
}: AbiiPageHeroProps) {
  const hasPreTitle = variant === "quiz-session" && preTitle != null;
  const adminVariant = variant === "admin" || variant === "admin-overview";
  const frame = getLearnerHeroMascotFrame(mascotSrc);
  const framed = (variant === "dashboard" || variant === "settings") && hasFramedHeroArtwork(mascotSrc);
  const heroHeight = variant === "dashboard" ? dashboardHeroHeightClass : "min-h-[180px] sm:min-h-[240px] lg:min-h-[280px]";
  const layoutHeight = variant === "dashboard" ? "min-h-[178px] md:min-h-[238px] xl:min-h-[278px]" : "min-h-[178px] sm:min-h-[238px] lg:min-h-[278px]";
  const learner = !adminVariant;
  const mood = animatedHeroes[variant];
  const animated = mood && <div data-abii-hero className="contents">
    <AbiiMascot mood={mood} label={mascotAlt} viewBox="130 40 1000 930" className={animatedHeroClass} />
  </div>;
  const route = useContext(LearnerRouteContext);
  const heroRef = useRef<HTMLElement>(null);
  const [failedMascot, setFailedMascot] = useState<string | null>(null);
  useLearnerEntrance(heroRef, headingId ?? variant, learner && animateEntrance, undefined, framed);
  const coordinated = learner && route !== null;
  const legacyEntrance = animateEntrance && !coordinated;
  const enter = legacyEntrance ? "abii-enter" : "";

  return (
    <section ref={heroRef}
      data-variant={variant}
      data-heading-size={headingSizeByVariant[variant]}
      aria-labelledby={headingId}
      style={framed ? framedHeroArtStyle(mascotSrc) : learner ? learnerHeroMobileArt(mascotSrc, frame.width, frame.height) : undefined}
      className={`abii-page-hero relative isolate overflow-hidden rounded-2xl border ${learner ? learnerHeroLayout.border : "border-border"} bg-secondary-surface font-sans sm:rounded-[20px] ${heroHeight} ${className}`}
    >
      <div className={`abii-page-hero__layout relative z-10 grid w-full items-stretch gap-0 ${framed ? framedHeroLayout.grid : contextualSubjects ? "grid-cols-[minmax(0,7fr)_minmax(0,3fr)] sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" : "grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"} ${layoutHeight} ${framed ? "max-sm:min-h-[180px]" : ""} ${learner && !framed ? learnerHeroLayout.grid : ""}`}>
        <div className={`abii-page-hero__content relative z-10 flex min-w-0 flex-col justify-center gap-2 py-4 pl-4 pr-7 sm:gap-3 sm:py-6 sm:pl-6 sm:pr-8 lg:py-8 lg:pl-8 lg:pr-8 ${framed ? framedHeroLayout.copy : learner ? learnerHeroLayout.copy : contextualSubjects ? "max-sm:pr-2" : ""}`}>
          {eyebrow != null && <div className={`abii-page-hero__eyebrow ${enter} min-w-0 text-xs font-medium leading-[1.35] text-primary sm:text-sm ${learner ? learnerHeroLayout.eyebrow : ""} [&>*]:my-0 [&>*]:text-primary`}>{eyebrow}</div>}
          {preTitle != null && <div className={`abii-page-hero__pre-title ${hasPreTitle ? "abii-enter-1" : "abii-enter-3"} min-w-0 break-words text-sm leading-[1.55] text-foreground`}>{preTitle}</div>}
          <div id={headingId} className={`abii-page-hero__title ${enter} ${hasPreTitle ? "abii-enter-2" : "abii-enter-1"} flex min-w-0 flex-col gap-1.5 break-words sm:block text-foreground [&>*]:my-0 [&_.abii-hero-heading]:text-balance [&_.abii-hero-heading]:text-2xl [&_.abii-hero-heading]:font-bold [&_.abii-hero-heading]:leading-[1.2] [&_.abii-hero-heading]:tracking-[-0.02em] [&_.abii-hero-heading]:text-foreground [&_.abii-hero-emphasis]:text-primary [&_.abii-hero-subheading]:text-sm [&_.abii-hero-subheading]:font-medium [&_.abii-hero-subheading]:leading-[1.4] [&_.abii-hero-subheading]:text-muted sm:[&_.abii-hero-heading]:text-[2rem] sm:[&_.abii-hero-heading]:leading-[1.15] sm:[&_.abii-hero-heading]:tracking-[-0.025em] lg:[&_.abii-hero-heading]:text-[2.5rem] lg:[&_.abii-hero-heading]:tracking-[-0.03em] ${contextualSubjects ? "[overflow-wrap:anywhere]" : ""} ${learner ? learnerHeroLayout.heading : ""}`}>{title}</div>
          {description != null && <div className={`abii-page-hero__description ${enter} ${hasPreTitle ? "abii-enter-3" : "abii-enter-2"} min-w-0 break-words text-[13px] font-normal leading-[1.5] text-muted sm:text-sm lg:text-base ${learner ? learnerHeroLayout.description : ""} [&>*]:my-0 [&>*]:text-muted`}>{description}</div>}
          {metadata != null && <div className={`abii-page-hero__metadata ${enter} abii-enter-3 min-w-0 break-words text-xs font-medium leading-[1.4] text-muted [&>*]:text-muted`}>{metadata}</div>}
        </div>
        {framed ? <div className={`abii-page-hero__mascot ${framedHeroLayout.art} ${failedMascot === mascotSrc ? "invisible" : ""}`}>
          <div className={`abii-page-hero__mascot-motion ${legacyEntrance ? "abii-enter-art" : ""} ${framedHeroLayout.frame} ${framedHeroLayout.entrance}`}>
            {animated || <Image src={mascotSrc} alt={mascotAlt} width={frame.width} height={frame.height} priority={priority} sizes="(max-width: 639px) 45vw, 260px" onError={() => setFailedMascot(mascotSrc)} className={framedHeroLayout.image} style={frame.imageStyle} />}
          </div>
        </div> : <div className={`abii-page-hero__mascot pointer-events-none absolute inset-y-0 ${contextualSubjects ? "left-[70%] sm:left-[60%]" : "left-[60%]"} right-3 flex items-end justify-end sm:right-6 lg:right-8 ${learner ? learnerHeroLayout.art : ""} ${learner && failedMascot === mascotSrc ? "invisible" : ""}`}>
          <div className={`abii-page-hero__mascot-motion ${legacyEntrance ? "abii-enter-art" : ""} relative ${mood ? "" : "overflow-hidden"} ${contextualSubjects ? "h-auto w-[min(100%,7.75rem)] sm:w-[min(100%,10.5rem)] lg:w-[min(100%,12.25rem)]" : "h-[88%] w-auto max-w-full sm:h-[90%] sm:max-w-none"} ${learner ? learnerHeroLayout.frame + " " + learnerHeroLayout.entrance : "max-sm:h-auto max-sm:w-full max-sm:max-h-[88%]"}`} style={{ aspectRatio: frame.aspectRatio }}>
            {animated || <Image src={mascotSrc} alt={mascotAlt} width={frame.width} height={frame.height} priority={priority} sizes="(max-width: 639px) 40vw, 420px" onError={learner ? () => setFailedMascot(mascotSrc) : undefined} className={`absolute max-w-none ${frame.fit === "contain" ? "object-contain" : "object-cover"} object-bottom ${learner ? learnerHeroLayout.image : ""}`} style={frame.imageStyle} />}
          </div>
        </div>}
      </div>
    </section>
  );
}
