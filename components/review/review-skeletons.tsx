import { SkeletonBlock } from "@/components/ui/skeleton";
import { getLearnerHeroMascotFrame } from "@/components/ui/abii-page-hero";
import { learnerHeroLayout, learnerHeroMobileArt } from "@/components/ui/learner-hero-layout";
import { reviewMasteryGeometry } from "@/components/progress/mastery-progress-bar";
import type { QuizType, ReviewScope } from "@/lib/quiz/types";
import { MASTERY_STREAK } from "@/lib/quiz/config";
import { attemptRow, completionScore, filterGrid, libraryGrid, libraryTrigger, modeGrid, performanceGrid, practiceGrid, proposedAnswerPanel, quizMetadata, quizMetadataGroup, quizProgressTrack, reviewAttemptList, reviewCard, reviewSetupCard, reviewSpacing, reviewWorkspace, queueFilterStrip, queueGroupRow, quizFeedbackLayout, scopeGrid, setupBand, setupChoiceGeometry, setupSummaryFooter, setupSummaryGeometry, setupSummaryGrid, truthSegment, truthTrack } from "./review-layout";

const bar = (className: string) => <SkeletonBlock className={`rounded-lg ${className}`} />;

function Hero() {
  const mascot = "/dashboard-hero/review.png";
  const frame = getLearnerHeroMascotFrame(mascot);
  return <div data-skeleton-section="hero" style={learnerHeroMobileArt(mascot, frame.width, frame.height)}
    className={`relative grid min-h-[180px] sm:grid-cols-[3fr_2fr] overflow-hidden rounded-2xl border bg-secondary-surface sm:min-h-[240px] sm:rounded-[20px] lg:min-h-[280px] ${learnerHeroLayout.border} ${learnerHeroLayout.grid}`}>
    <div className={`flex min-w-0 flex-col justify-center gap-3 p-4 sm:p-6 lg:p-8 ${learnerHeroLayout.copy}`}>
      {bar("h-3 w-28 max-w-full " + learnerHeroLayout.eyebrowBar)}{bar("h-8 w-11/12 max-w-md sm:h-10 " + learnerHeroLayout.headingBar)}{bar("h-3 w-4/5 max-w-sm " + learnerHeroLayout.descriptionBar)}
    </div>
    <div className={`pointer-events-none absolute inset-y-0 left-[60%] right-3 flex items-end justify-end sm:right-6 lg:right-8 ${learnerHeroLayout.art}`}>{bar("aspect-[904/1264] h-[88%] w-auto max-w-full rounded-t-full bg-border sm:h-[90%] sm:max-w-none " + learnerHeroLayout.frame)}</div>
  </div>;
}

function Crumb({ exit = false }: { exit?: boolean }) {
  return <div data-skeleton-section="breadcrumb" className="flex items-center justify-between gap-3">
    {bar("size-11 sm:h-4 sm:w-32")}
    {exit && bar("h-11 w-24")}
  </div>;
}

function Rows({ count, className }: { count: number; className: string }) {
  return <div className="divide-y divide-border">{Array.from({ length: count }, (_, index) => <div key={index} className={className}>
    {bar("h-3 w-7 shrink-0")}<div className="min-w-0 flex-1 space-y-2">{bar("h-4 w-4/5")}{bar("h-3 w-24 max-w-full")}</div>{bar("h-4 w-12 shrink-0")}
  </div>)}</div>;
}

export function ReviewSkeleton({ queueRows }: { queueRows?: number }) {
  return <div className={`@container/review ${reviewWorkspace}`}>
    <Hero />
    <section data-skeleton-section="today-practice" className={reviewCard}>
      {bar("h-6 w-44")}<div className={`${reviewSpacing.heading} ${practiceGrid}`}>
        <div className={`flex min-h-28 flex-col justify-center gap-2 rounded-2xl bg-secondary-surface ${reviewSpacing.panel}`}>{bar("h-10 w-16")}{bar("h-4 w-24")}</div>
        <div className="min-w-0 space-y-2 self-center">{bar("h-6 w-56 max-w-full")}{bar("h-4 w-4/5")}{bar("h-3 w-36")}<div className={`${reviewSpacing.heading} flex flex-wrap ${reviewSpacing.buttons}`}>{bar("h-12 w-36 max-w-full")}{bar("h-12 w-28 max-w-full")}</div></div>
      </div>
    </section>
    <section data-skeleton-section="review-workspace" className={reviewCard}>
      {bar("h-6 w-44")}<div className={`${reviewSpacing.heading} flex flex-wrap gap-x-4 sm:gap-x-6 border-b border-border`}>{bar("h-11 w-28 max-w-full")}{bar("h-11 w-32 max-w-full")}</div>
      <div className={`${reviewSpacing.insetTop} ${reviewSpacing.stack}`}>
        <div className={`${queueFilterStrip} overflow-hidden`}>{["w-16", "w-20", "w-36", "w-32"].map(width => <div key={width}>{bar(`h-11 ${width}`)}</div>)}</div>
        <Rows count={Math.min(queueRows ?? 3, 4)} className={queueGroupRow} />
        <div className={`${reviewSpacing.panel} rounded-xl border border-border bg-background`}>{bar("h-11 w-48 max-w-full")}</div>
      </div>
    </section>
  </div>;
}

function SetupChoiceSkeleton({ layout }: { layout: "filter" | "scope" | "mode" }) {
  return <div className={`${setupChoiceGeometry.base} ${setupChoiceGeometry[layout]} bg-background`}>
    {bar(setupChoiceGeometry.icon)}
    <div className={`${setupChoiceGeometry.copy} ${layout === "scope" ? "w-4/5 @[24rem]/scope:w-full" : "w-full"}`}>
      {bar("h-4 w-4/5")}
      {layout !== "scope" && <>{bar("h-3 w-full")}{layout === "mode" && bar("h-3 w-2/3")}</>}
    </div>
    {layout === "filter" && bar("h-5 w-7 shrink-0")}
    {layout === "mode" && bar("mt-auto h-4 w-20 max-w-full")}
  </div>;
}

export function ReviewSetupSkeleton({ scope, unavailable = false }: { scope?: ReviewScope; unavailable?: boolean }) {
  return <div className={`@container/review ${reviewWorkspace}`}>
    <Crumb /><Hero />
    {unavailable ? <div className={`${reviewSetupCard} space-y-4`}>{bar("h-6 w-56 max-w-full")}{bar("h-12 w-32")}</div> : <>
      <div className={setupBand}>
        <div data-skeleton-section="review-filter" className={`${reviewSetupCard} @[54rem]:col-span-5`}>
          {bar("mb-3 h-6 w-32")}
          <div className={filterGrid}>{[0, 1].map(index => <SetupChoiceSkeleton key={index} layout="filter" />)}</div>
        </div>
        <div data-skeleton-section="scope" className={`@container/scope ${reviewSetupCard} @[54rem]:col-span-7`}>
          {bar("mb-3 h-6 w-32")}
          <div className={scopeGrid}>{[0, 1, 2].map(index => <SetupChoiceSkeleton key={index} layout="scope" />)}</div>
          {scope && scope !== "all" && <div className={`mt-4 ${libraryGrid}`}>
            {Array.from({ length: scope === "topic" ? 2 : 1 }, (_, index) => <div key={index} className="min-w-0">
              {bar("h-4 w-12")}<div className={`mt-1 ${libraryTrigger}`}>{bar("size-4 shrink-0")}{bar("h-4 w-2/3")}{bar("ml-auto size-4 shrink-0")}</div>
            </div>)}
          </div>}
          {bar("mt-3 h-3 w-44 max-w-full")}
        </div>
      </div>
      <div data-skeleton-section="quiz-modes" className={reviewSetupCard}>
        {bar("mb-3 h-6 w-28")}<div className={modeGrid}>{Array.from({ length: 4 }, (_, index) => <SetupChoiceSkeleton key={index} layout="mode" />)}</div>
        <div className="mt-4 flex min-h-12 items-center justify-between gap-2 border-t border-border pt-1">{bar("h-4 w-44 max-w-[75%]")}{bar("size-4")}</div>
      </div>
      <div data-skeleton-section="summary" className={setupSummaryGeometry.card}>
        {bar("h-7 w-36 max-w-full")}
        <div className={setupSummaryGrid}>
          <div className={setupSummaryGeometry.eligiblePanel}>
            <div className={setupSummaryGeometry.eligibleMeasure}>
              {bar("h-5 w-28 max-w-full")}
              {bar(`${setupSummaryGeometry.eligibleCount} h-[1em] w-[1.2em] max-w-full`)}
            </div>
            <div className={setupSummaryGeometry.eligibleMode}>{bar("h-5 w-28 max-w-full")}</div>
          </div>
          <div className={setupSummaryGeometry.details}>
            <div className={setupSummaryGeometry.metadata}>
              {Array.from({ length: scope === "topic" ? 4 : scope === "subject" ? 3 : 2 }, (_, index) => <div key={index} className={setupSummaryGeometry.field}>
                {bar("h-4 w-20 max-w-full")}
                {bar(`${setupSummaryGeometry.fieldValue} h-[1.5em] w-32 max-w-full`)}
              </div>)}
            </div>
            <div data-skeleton-section="scope-mastery" className={setupSummaryGeometry.mastery}>
              <div className="grid min-w-0 gap-3">
                <div className={reviewMasteryGeometry.header}>{bar("h-5 w-28 max-w-full")}{bar(`${reviewMasteryGeometry.percentage} h-[1em] w-[1.9em] shrink-0`)}</div>
                <SkeletonBlock className={`${reviewMasteryGeometry.track} rounded-full`} />
              </div>
              {bar("h-5 w-96 max-w-full")}
              <div className={setupSummaryGeometry.indicators}>
                {Array.from({ length: 4 }, (_, index) => <div key={index} className={setupSummaryGeometry.indicator}>
                  <SkeletonBlock className={setupSummaryGeometry.indicatorIcon} />
                  <div className={`${setupSummaryGeometry.indicatorCopy} flex-1`}>{bar("h-5 w-24 max-w-full")}{bar("h-4 w-16 max-w-full")}</div>
                </div>)}
              </div>
            </div>
          </div>
        </div>
        <div className={setupSummaryFooter}>{bar("h-5 w-3/5 min-w-0")}{bar(`${setupSummaryGeometry.action} @[35rem]/summary:min-w-36`)}</div>
      </div>
    </>}
  </div>;
}

export function QuizSessionSkeleton({ renderer, itemCount, optionCount, hasHint, hasFeedback, explanation, unavailable }: { renderer?: QuizType; itemCount?: number; optionCount?: number; hasHint?: boolean; hasFeedback?: boolean; explanation?: boolean; unavailable?: boolean }) {
  return <div className={`@container/review ${reviewWorkspace}`}>
    <Crumb exit={!unavailable} /><Hero />
    {unavailable ? <div className={`${reviewCard} space-y-3`}>{bar("h-6 w-56 max-w-full")}{bar("h-4 w-44")}{bar("h-12 w-32")}</div> : <>
    <section data-skeleton-section="question" className={reviewCard}>
      <div className={quizMetadata}>
        <div className={quizMetadataGroup}>
          {bar("h-3 w-12")}{bar("h-3 w-24")}
          <div className="inline-flex items-center gap-1.5">{bar(quizProgressTrack)}{bar("h-3 w-7")}</div>
          {bar("h-3 w-16")}
        </div>
        <div className={quizMetadataGroup}>
          {bar("h-3 w-12")}<div className="flex items-center gap-1">{Array.from({ length: MASTERY_STREAK }, (_, index) => <div key={index}>{bar("size-2 rounded-full")}</div>)}</div>
          {bar("h-6 w-32 rounded-full")}
        </div>
      </div>
      {bar("mt-4 h-4 w-36 max-w-full")}
      {bar(`${reviewSpacing.heading} h-7 w-4/5`)}
      {hasFeedback && <div data-skeleton-section="graded-feedback" className={`${reviewSpacing.heading} ${quizFeedbackLayout} bg-background`}>
        <div className="flex items-end justify-center">{bar("h-28 w-2/3 max-w-28 rounded-t-full md:h-40")}</div>
        <div className={`min-w-0 space-y-2 self-center ${reviewSpacing.panel}`}>{bar("h-3 w-24 max-w-full")}{bar("h-6 w-5/6")}{bar("h-3 w-2/3")}</div>
      </div>}
      {explanation && bar(`${reviewSpacing.heading} h-20 w-full rounded-xl`)}
      {renderer === "true-false" && <div className={proposedAnswerPanel}>{bar("h-4 w-28")}{bar("h-6 w-2/3 @[39rem]:h-8")}</div>}
      <div className={`${reviewSpacing.heading} ${reviewSpacing.stack}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {bar("h-4 w-32")}{renderer === "enumeration-identification" && bar("h-4 w-20")}
        </div>
        <div className={reviewSpacing.answers}>
      {renderer === "true-false" ? <div className={truthTrack}>
        {[0, 1].map(index => <div key={index} className={truthSegment}>{bar("size-4 shrink-0")}{bar("h-4 w-10")}</div>)}
      </div> :
        renderer === "identification" ? bar("h-12 w-full") :
        renderer ? <div className={reviewSpacing.answers}>
          {Array.from({ length: renderer === "enumeration-identification" ? itemCount ?? 2 : optionCount ?? 4 }, (_, index) => <div key={index} className={`flex items-center gap-3 rounded-xl ${renderer === "enumeration-identification" ? "min-h-12" : "bg-background " + reviewSpacing.choice}`}>{bar("size-7 shrink-0 rounded-full")}{bar("h-4 w-2/3")}</div>)}
        </div> : bar("h-20 w-full")}
          <div className="min-h-[34px]" />
        </div>
      <div className={`${reviewSpacing.automatic} border border-border`}>
        {[0, 1].map(index => <div key={index} className="min-w-0 space-y-1">
          <div className="flex min-h-11 flex-wrap items-center gap-x-3">{bar("h-4 w-24")}{index === 1 && bar("h-11 w-20")}</div>
          {bar("h-5 w-full")}{bar("h-4 w-1/2")}
        </div>)}
      </div>
      <div className={reviewSpacing.sessionActions}>
        <div>{hasHint && bar("h-11 w-full sm:w-44")}</div>{bar(`h-12 rounded-full ${reviewSpacing.sessionPrimary}`)}
      </div>
      </div>
    </section>
    <div data-skeleton-section="session-details" className={reviewCard}>{bar("h-11 w-36")}</div>
    </>}
  </div>;
}

export function QuizCompletionSkeleton({ knownQuestionCount, unavailable }: { knownQuestionCount?: number; unavailable?: boolean }) {
  return <div className={`@container/review ${reviewWorkspace}`}>
    <Crumb /><Hero />
    {unavailable ? <div className={`${reviewCard} space-y-4`}>{bar("h-6 w-56 max-w-full")}{bar("h-12 w-32")}</div> : <>
    <div data-skeleton-section="results" className={completionScore.card}>
      <div className={completionScore.header}>{bar("h-6 w-44 max-w-full")}{bar("h-4 w-32 max-w-full")}</div>
      <div className={`${reviewSpacing.heading} ${completionScore.grid}`}>
        <div className={completionScore.accuracy}>
          <div className={`${completionScore.donut} grid place-items-center`}>{bar("aspect-square w-[8.25rem] max-w-full rounded-full")}</div>
          {bar("mx-auto h-4 w-36 max-w-full")}
        </div>
        <div className="min-w-0">
          {bar(`${completionScore.mastery} h-[1.375em] w-[16em] max-w-full`)}
          <div className={`${reviewSpacing.heading} ${completionScore.attempts}`}>{[0, 1].map(index => <div key={index} className={`${completionScore.attemptCard} bg-background`}>
            <div className={completionScore.attemptLabel}>{bar("size-5 shrink-0 rounded-full")}{bar("h-5 w-24 max-w-full")}</div>
            {bar(`${completionScore.attemptCount} h-[1em] w-[1.8em] max-w-full`)}
          </div>)}</div>
        </div>
      </div>
      <div className={completionScore.metadata}>{bar("h-5 w-32 max-w-full")}{bar("h-5 w-28 max-w-full")}{bar("h-5 w-24 max-w-full")}</div>
    </div>
    <div data-skeleton-section="performance" className={reviewCard}>
      {bar("h-6 w-60 max-w-full")}{bar("mt-2 h-5 w-72 max-w-full")}<div className={`${reviewSpacing.heading} ${performanceGrid}`}>{Array.from({ length: 3 }, (_, index) => <div key={index} className={`space-y-2 rounded-2xl bg-background ${reviewSpacing.panel}`}>{bar("h-4 w-32 max-w-full")}{bar("h-7 w-16")}{bar("h-3 w-20")}{bar("mt-4 h-7 w-full")}{bar("h-3 w-28 max-w-full")}</div>)}</div>
    </div>
    <div data-skeleton-section="question-review" className={reviewCard}>
      {bar("h-6 w-44")}<div className={`${reviewSpacing.heading} mb-4 flex flex-wrap ${reviewSpacing.buttons}`}>{bar("h-11 w-12")}{bar("h-11 w-20")}{bar("h-11 w-24")}</div>
      {knownQuestionCount === 0 ? bar("h-12 w-full") : <div className={reviewAttemptList}><Rows count={Math.min(knownQuestionCount ?? 3, 9)} className={attemptRow} /></div>}
      <div className={`${reviewSpacing.heading} ${reviewSpacing.insetTop} border-t border-border`}>{bar("h-3 w-36")}</div>
    </div>
    <div data-skeleton-section="next-actions" className={reviewCard}>
      <div className="flex flex-col gap-3 @[35rem]:flex-row @[35rem]:items-center @[35rem]:justify-between"><div className="space-y-2">{bar("h-6 w-36")}{bar("h-5 w-48 max-w-full")}</div>{bar("h-12 w-full @[35rem]:w-36")}</div>
      <div className={`${reviewSpacing.heading} ${reviewSpacing.insetTop} ${reviewSpacing.nextLinks}`}>{bar("h-11 w-full")}{bar("h-11 w-full")}{bar("h-11 w-full")}</div>
    </div>
    </>}
  </div>;
}
