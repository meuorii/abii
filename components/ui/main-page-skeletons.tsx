import { profileLayout } from "@/components/profile/profile-layout";
import { NotificationInboxSkeleton } from "@/components/notifications/notification-inbox-skeleton";
import { notificationLayout } from "@/components/notifications/notification-layout";
import { settingsLayout } from "@/components/settings/settings-layout";
import { NotificationSettingsSkeleton, SaveFooterSkeleton, SettingsBar, SettingsManagementSkeleton, SoundStudioSkeleton } from "@/components/settings/settings-placeholders";
import { WorkspaceSkeleton } from "@/components/subjects/workspace-skeleton";
import { dashboardContainerClass, dashboardGridClass, dashboardHeroSlotClass, dashboardWorkspaceClass } from "@/components/dashboard/dashboard-layout";
import { DashboardReviewCalendarSkeleton } from "@/components/dashboard/dashboard-review-calendar-skeleton";
import { SkeletonBlock, SkeletonCircle } from "@/components/ui/skeleton";
import { progressEditorial as editorial, progressLayout, progressWorkspace } from "@/components/progress/progress-layout";
import Image from "next/image";
import { dashboardHeroHeightClass, framedHeroArtStyle, framedHeroLayout, getLearnerHeroMascotFrame, learnerHeroLayout, learnerHeroMobileArt } from "@/components/ui/learner-hero-layout";
import { LearnerPaginationSkeleton } from "@/components/ui/learner-pagination";
import { studyDayKey } from "@/lib/badges/study-day";
import { studyCalendarPlaceholderRange } from "@/lib/progress/study-calendar";

type HeroVariant = "dashboard" | "subjects" | "review" | "progress" | "badges" | "settings" | "profile" | "notifications" | "admin";

function Bar({ className = "" }: { className?: string }) { return <SkeletonBlock className={`rounded-lg ${className}`} />; }
export function MainPageHeroSkeleton({ variant, className = "" }: { variant: HeroVariant; className?: string }) {
  const src = variant === "admin" ? "/dashboard-hero/admin/admin-overview.png" : variant === "dashboard" ? "/dashboard-hero/dashboard.png" : variant === "review" ? "/dashboard-hero/review.png" : variant === "progress" ? "/dashboard-hero/progress.png" : variant === "badges" ? "/dashboard-hero/badges.png" : variant === "settings" ? "/dashboard-hero/settings.png" : variant === "profile" ? "/dashboard-hero/profile-hero.png" : variant === "notifications" ? "/dashboard-hero/notifications.png" : "/dashboard-hero/my-subjects.png";
  const frame = getLearnerHeroMascotFrame(src);
  const learner = variant !== "admin";
  const framed = variant === "dashboard" || variant === "settings";
  const mobileArt = framed ? framedHeroArtStyle(src) : learner ? learnerHeroMobileArt(src, frame.width, frame.height) : undefined;
  const eyebrowBar = learner ? learnerHeroLayout.eyebrowBar : "";
  const headingBar = learner ? learnerHeroLayout.headingBar : "";
  const descriptionBar = learner ? learnerHeroLayout.descriptionBar : "";
  return <section data-skeleton-section="hero" aria-hidden="true" style={mobileArt} className={`relative isolate grid items-stretch overflow-hidden rounded-2xl border ${learner ? learnerHeroLayout.border : "border-border"} bg-secondary-surface sm:rounded-[20px] ${variant === "dashboard" ? dashboardHeroHeightClass : "min-h-[180px] sm:min-h-[240px] lg:min-h-[280px]"} ${framed ? framedHeroLayout.grid : "grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"} ${learner && !framed ? learnerHeroLayout.grid : ""} ${className}`}>
    <div className={`relative z-10 flex min-w-0 flex-col justify-center py-4 pl-4 pr-7 sm:py-6 sm:pl-6 sm:pr-8 lg:py-8 lg:pl-8 ${framed ? framedHeroLayout.copy : learner ? learnerHeroLayout.copy : ""}`}>
      {variant === "profile" ? <div className="grid gap-1.5 sm:gap-3"><Bar className={"h-3 w-24 max-w-full " + eyebrowBar} /><Bar className={"h-7 w-full max-w-[390px] bg-border sm:h-9 lg:h-11 " + headingBar} /><Bar className={"h-7 w-3/4 bg-border sm:hidden " + headingBar} /><Bar className={"h-3 w-full max-w-[350px] " + descriptionBar} /><Bar className={"h-3 w-3/4 max-w-[220px] " + descriptionBar} /></div> : <><Bar className={"h-3 w-24 bg-border " + eyebrowBar} />{variant === "dashboard" || variant === "admin" ? <div className={`space-y-1 ${learner ? "max-sm:space-y-1.5" : ""}`}><Bar className={"h-7 w-full max-w-[490px] bg-border sm:h-11 " + headingBar} /><Bar className={"h-7 w-4/5 max-w-[390px] bg-border sm:h-11 " + headingBar} /></div> : <Bar className={"h-6 w-full max-w-[330px] bg-border sm:h-9 " + headingBar} />}<Bar className={"h-3 w-full max-w-[300px] " + descriptionBar} /><Bar className={"h-3 w-4/5 max-w-[240px] " + descriptionBar} /></>}
    </div>
    {framed ? <div aria-hidden="true" className={framedHeroLayout.art}>
      <div className={framedHeroLayout.frame}>{variant === "dashboard" ? <SkeletonBlock className="h-full w-full rounded-t-[40%]" /> : <Image src={src} alt="" width={frame.width} height={frame.height} sizes="(max-width: 639px) 45vw, 260px" className={framedHeroLayout.image} style={frame.imageStyle} />}</div>
    </div> : <div aria-hidden="true" className={`pointer-events-none absolute inset-y-0 left-[60%] right-3 flex items-end justify-end sm:right-6 lg:right-8 ${learner ? learnerHeroLayout.art : ""}`}><div className={`relative h-[88%] w-auto max-w-full overflow-hidden ${variant === "admin" ? "max-sm:h-auto max-sm:w-full max-sm:max-h-[88%]" : learnerHeroLayout.frame} sm:h-[90%] sm:max-w-none`} style={{ aspectRatio: frame.aspectRatio }}><Image src={src} alt="" width={frame.width} height={frame.height} sizes="(max-width: 639px) 40vw, 420px" className={`absolute max-w-none ${frame.fit === "contain" ? "object-contain object-bottom" : "object-cover object-bottom"} ${learner ? learnerHeroLayout.image : ""}`} style={frame.imageStyle} /></div></div>}
  </section>;
}

export function DashboardSkeleton() {
  return <div className={dashboardWorkspaceClass + " " + dashboardContainerClass}>
    <div className={dashboardGridClass}>
      <MainPageHeroSkeleton variant="dashboard" className={dashboardHeroSlotClass} />
      <DashboardReviewCalendarSkeleton range={studyCalendarPlaceholderRange(studyDayKey(new Date()))} />
    </div>
  </div>;
}

export function SubjectsSkeleton() {
  return <WorkspaceSkeleton kind="folders" tabs="library" />;
}

function ProgressHeadingSkeleton() {
  return <div className="grid min-w-0 gap-2"><Bar className="h-6 w-44 max-w-full" /><Bar className="h-5 w-72 max-w-full" /></div>;
}

function ProgressMetricSkeleton() {
  return <div className="grid min-w-0 gap-2">
    <Bar className="h-5 w-32 max-w-full" />
    <Bar className={progressLayout.metricValue + " h-[1em] w-[1.8em] max-w-full"} />
  </div>;
}

function ProgressTabsSkeleton({ insights = false, selected = 0 }: { insights?: boolean; selected?: 0 | 1 }) {
  return <div className={editorial.tabs}>
    {[0, 1].map((index) => <div key={index} className={editorial.tab + " grid place-items-center" + (index === selected ? " bg-secondary-surface" : "")}>
      <Bar className={insights ? "h-4 w-24 max-w-full" : "h-4 w-16 max-w-full"} />
    </div>)}
  </div>;
}

function ProgressBreakdownRowSkeleton({ topic }: { topic: boolean }) {
  return <div className={editorial.splitRow}>
    <div className={editorial.entry}>
      <Bar className="h-6 w-48 max-w-full" />
      {topic && <Bar className="h-5 w-32 max-w-full" />}
      <div className={editorial.inlineMetadata}><Bar className="h-5 w-56 max-w-full" /></div>
      <div className={topic ? editorial.topicStats : editorial.desktopStats}>
        {Array.from({ length: topic ? 2 : 4 }, (_, index) => <div key={index} className={editorial.stat}>
          <Bar className="h-5 w-16 max-w-full" />
          <Bar className={editorial.statValue + " h-[1em] w-[2em] max-w-full"} />
        </div>)}
      </div>
    </div>
    <div className={editorial.masteryPanel + (topic ? "" : " " + editorial.masteryPair)}>
      <div className={editorial.stat}>
        <Bar className="h-5 w-17 max-w-full" />
        <Bar className={editorial.masteryValue + " h-[1em] w-[2em] max-w-full"} />
      </div>
      {!topic && <div className={editorial.stat + " " + editorial.metricDivider}>
        <Bar className="h-5 w-17 max-w-full" />
        <Bar className={editorial.masteryValue + " h-[1em] w-[2em] max-w-full"} />
      </div>}
      <div className={editorial.track + " col-span-full"} />
      <Bar className="col-span-full h-5 w-40 max-w-full" />
    </div>
    <div className={editorial.navigation + " " + editorial.splitNavigation}><Bar className="h-4 w-26 max-w-full" /></div>
  </div>;
}

export function ProgressSkeleton({ breakdownTab = "subjects", insightsTab = "practice", showTopicFilter = false }: {
  breakdownTab?: "subjects" | "topics";
  insightsTab?: "practice" | "sessions";
  showTopicFilter?: boolean;
}) {
  const p = progressLayout;
  return <div className="@container/progress">
    <div className={progressWorkspace}>
      <MainPageHeroSkeleton variant="progress" />
      <div className={p.band}>
        <section data-skeleton-section="learning-overview" className={p.overview + " " + p.card}>
          <ProgressHeadingSkeleton />
          <div className={p.donutGroup}>
            <div className={p.donut}>
              <div className="absolute inset-[1%] rounded-full border-[clamp(12px,3cqi,24px)] border-secondary-surface" />
              <div className="absolute inset-0 grid content-center justify-items-center gap-2">
                <Bar className={p.metricValue + " h-[1em] w-[1.8em]"} />
                <Bar className="h-5 w-24" />
              </div>
            </div>
            <Bar className="mx-auto h-5 w-56 max-w-full @[32rem]/progress-card:mx-0" />
          </div>
          <div className={p.metricPair + " " + p.divider}><ProgressMetricSkeleton /><ProgressMetricSkeleton /></div>
          <Bar className={p.disclosure + " w-full"} />
        </section>
        <section data-skeleton-section="study-activity" className={p.activity + " " + p.card}>
          <div className={p.header}>
            <ProgressHeadingSkeleton />
            <div className={p.periods}>{[0, 1, 2].map((period) => <Bar key={period} className={p.period + " @[34rem]/progress-card:w-16"} />)}</div>
          </div>
          <div className={p.metricPair}><ProgressMetricSkeleton /><ProgressMetricSkeleton /></div>
          <div className="grid min-w-0 gap-3">
            <div className={p.plot + " mx-4 flex flex-col justify-evenly border-b border-l border-border"}>{[0, 1, 2, 3, 4].map((line) => <div key={line} className="border-t border-border" />)}</div>
            <div className={p.legend}><Bar className="h-5 w-28" /><Bar className="h-5 w-32" /></div>
            <Bar className={p.disclosure + " w-full"} />
          </div>
        </section>
      </div>
      <section data-skeleton-section="learning-breakdown" className={editorial.card}>
        <div className={editorial.header}><ProgressHeadingSkeleton /><ProgressTabsSkeleton selected={breakdownTab === "topics" ? 1 : 0} /></div>
        <div className={editorial.collection}>
          {breakdownTab === "topics" && showTopicFilter && <div className="grid w-full max-w-sm gap-2"><Bar className="h-5 w-20" /><Bar className="h-11 w-full" /></div>}
          <div className={editorial.list}>
            {[0, 1, 2].map((row) => <ProgressBreakdownRowSkeleton key={row} topic={breakdownTab === "topics"} />)}
          </div>
          <LearnerPaginationSkeleton editorial />
        </div>
      </section>
      <section data-skeleton-section="study-insights" className={editorial.card}>
        <div className={editorial.header}><ProgressHeadingSkeleton /><ProgressTabsSkeleton insights selected={insightsTab === "sessions" ? 1 : 0} /></div>
        {insightsTab === "sessions" ? <div className={editorial.collection}>
          <ProgressHeadingSkeleton />
          <div className={editorial.list}>
            {[0, 1].map((row) => <div key={row} className={editorial.splitRow}>
              <div className={editorial.entry}><Bar className="h-5 w-40 max-w-full" /><Bar className="h-5 w-52 max-w-full" /></div>
              <div className={editorial.sessionAccuracy}>
                <Bar className="h-5 w-28 max-w-full" />
                <Bar className={editorial.sessionValue + " h-[1em] w-[2em] max-w-full"} />
                <Bar className="h-5 w-20 max-w-full" />
              </div>
            </div>)}
          </div>
          <div className={editorial.footer}><Bar className="h-11 w-28 max-w-full rounded-xl" /></div>
        </div> : <div className={editorial.practice}>
          <div className={editorial.practiceColumn}>
            <ProgressHeadingSkeleton />
            <div className={editorial.list}>
              {[0, 1].map((row) => <div key={row} className={editorial.practiceRow}>
                <div className={editorial.entry}><Bar className="h-5 w-64 max-w-full" /><Bar className="h-5 w-28 max-w-full" /></div>
                <div className={editorial.practiceMetrics}>
                  <Bar className={editorial.incorrectCount + " h-[1em] w-[5.5em] max-w-full"} />
                  <Bar className="h-5 w-24 max-w-full" />
                </div>
                <div className={editorial.navigation}><Bar className="h-4 w-26 max-w-full" /></div>
              </div>)}
            </div>
          </div>
          <div className={editorial.revisit}>
            <ProgressHeadingSkeleton />
            <div className={editorial.revisitList}>
              {[0, 1, 2].map((row) => <div key={row} className={editorial.revisitRow}>
                <Bar className="h-5 w-32 max-w-full" />
                <Bar className="h-5 w-24 max-w-full" />
                <div className={editorial.track} />
              </div>)}
            </div>
            <div className={editorial.footer + " mt-auto"}><Bar className="h-11 w-36 max-w-full rounded-xl" /></div>
          </div>
        </div>}
      </section>
    </div>
  </div>;
}

export function SettingsSkeleton() {
  return <div className={settingsLayout.workspace}>
    <MainPageHeroSkeleton variant="settings" />
    <section data-skeleton-section="study-preferences" aria-hidden="true" className={settingsLayout.card}>
      <SettingsBar className={settingsLayout.heading + " h-[1.25em] w-48"} />
      <SettingsBar className={settingsLayout.description + " h-4 w-80"} />
      <div className={settingsLayout.content}>
        <div className={settingsLayout.trio}>{[0, 1, 2].map((field) => <div key={field} className={settingsLayout.field}>
          <SettingsBar className={settingsLayout.label + " h-[1.35em] w-40"} />
          <SettingsBar className={settingsLayout.control + " w-full"} />
          <SettingsBar className="h-4 w-56" />
        </div>)}</div>
        <SaveFooterSkeleton />
      </div>
    </section>
    <section data-skeleton-section="sound-feedback" aria-hidden="true" className={settingsLayout.card}>
      <SettingsBar className={settingsLayout.heading + " h-[1.25em] w-48"} />
      <SettingsBar className={settingsLayout.description + " h-4 w-72"} />
      <div className={settingsLayout.content}><SoundStudioSkeleton /></div>
    </section>
    <section data-skeleton-section="notification-preferences" aria-hidden="true" className={settingsLayout.card}>
      <SettingsBar className={settingsLayout.heading + " h-[1.25em] w-64"} />
      <div className={settingsLayout.content}><NotificationSettingsSkeleton /></div>
    </section>
    <section data-skeleton-section="data-privacy" aria-hidden="true" className={settingsLayout.card}>
      <SettingsBar className={settingsLayout.heading + " h-[1.25em] w-40"} />
      <SettingsBar className={settingsLayout.description + " h-4 w-80"} />
      <div className={settingsLayout.content}><SettingsManagementSkeleton /></div>
    </section>
    <section data-skeleton-section="danger-zone" aria-hidden="true" className={settingsLayout.card}>
      <SettingsBar className={settingsLayout.heading + " h-[1.25em] w-32"} />
      <SettingsBar className={settingsLayout.description + " h-4 w-80"} />
      <div className={settingsLayout.content}><SettingsManagementSkeleton /></div>
    </section>
  </div>;
}

export function ProfileSkeleton() {
  const layout = profileLayout;
  const card = layout.card + " " + layout.sectionGap;
  const heading = (width: string) => <Bar className={layout.heading + " h-[1.25em] max-w-full " + width} />;
  const control = layout.inputSize + " w-full rounded-xl";

  return <div className={layout.workspace}>
    <MainPageHeroSkeleton variant="profile" />
    <div aria-hidden="true" className={layout.container}>
      <div className={layout.accountGrid}>
        <div className={layout.identityBand}>
          <section data-skeleton-section="personal-identity" className={card}>
            {heading("w-32")}
            <div className={layout.identity}>
              <SkeletonCircle className={layout.avatar} />
              <div className="grid justify-items-center gap-1">
                <Bar className="h-6 w-36 max-w-full" />
                <Bar className={layout.supporting + " h-[1.625em] w-20"} />
              </div>
            </div>
            <div className="grid min-w-0 gap-2">
              <Bar className="h-12 w-full rounded-xl" />
              <div className={layout.secondaryActions}>
                <div className="grid h-12 w-20 place-items-center"><Bar className="h-3.5 w-16" /></div>
                <div className="grid h-12 w-24 place-items-center"><Bar className="h-3.5 w-20" /></div>
              </div>
              <Bar className={layout.supporting + " mx-auto h-[1.625em] w-56 max-w-full"} />
            </div>
          </section>
          <section data-skeleton-section="account-verification" className={card}>
            {heading("w-48")}
            <div className={layout.verificationRow}>
              <Bar className={layout.verificationIcon} />
              <div className="grid min-w-0 gap-1"><Bar className="h-5 w-28 max-w-full" /><Bar className={layout.supporting + " h-[1.625em] w-52 max-w-full"} /></div>
            </div>
            <div className={layout.verificationRow + " " + layout.membership}>
              <div className="grid w-12 place-items-center @min-[54rem]/profile:w-14"><Bar className="size-5" /></div>
              <div className="min-w-0"><Bar className={layout.supporting + " h-[1.625em] w-20"} /><Bar className="h-[23px] w-32 max-w-full" /></div>
            </div>
          </section>
        </div>
        <div className={layout.stack}>
          <section data-skeleton-section="personal-information" className={card}>
            <div className="space-y-2">{heading("w-48")}<Bar className={layout.body + " h-[1.625em] w-72 max-w-full"} /></div>
            <div className={"grid min-w-0 " + layout.sectionGap}>
              <div className={layout.field}><Bar className="h-5 w-20" /><Bar className={control} /></div>
              <div className={layout.field}>
                <div className="flex flex-wrap gap-x-3 items-baseline justify-between"><Bar className="h-5 w-24" /><Bar className="h-4 w-14" /></div>
                <Bar className={control} />
                <Bar className={layout.supporting + " h-[1.625em] w-80 max-w-full"} />
              </div>
              <div className={layout.footer}><Bar className="h-12 w-full rounded-xl @min-[38rem]/profile:w-28" /></div>
            </div>
          </section>
          <section data-skeleton-section="password-security" className={layout.card + " " + layout.splitHeader}>
            <div className={layout.headerRow}>
              <div className={layout.verificationRow}>
                <Bar className={layout.securityIcon} />
                <div className="min-w-0 space-y-2">{heading("w-48")}<Bar className={layout.body + " h-[1.625em] w-52 max-w-full"} /></div>
              </div>
              <Bar className="h-12 w-full rounded-xl @min-[31rem]/profile-card:w-40 @min-[31rem]/profile-card:shrink-0" />
            </div>
          </section>
          <section data-skeleton-section="delete-account" className={layout.card + " " + layout.splitHeader}>
            <div className={layout.headerRow}>
              <div className="min-w-0 space-y-2">
                {heading("w-36")}
                <div className="flex min-w-0 flex-wrap gap-x-1">
                  <Bar className={layout.body + " h-[1.625em] w-56 max-w-full"} />
                  <Bar className={layout.body + " h-[1.625em] w-40 max-w-full"} />
                </div>
              </div>
              <Bar className="h-12 w-full rounded-xl @min-[31rem]/profile-card:w-36 @min-[31rem]/profile-card:shrink-0" />
            </div>
          </section>
        </div>
      </div>
    </div>
  </div>;
}

export function NotificationsSkeleton() {
  return <div className={notificationLayout.workspace}>
    <MainPageHeroSkeleton variant="notifications" />
    <NotificationInboxSkeleton />
  </div>;
}
