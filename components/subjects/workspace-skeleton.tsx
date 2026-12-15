
import { SkeletonBlock, SkeletonRegion } from "@/components/ui/skeleton";
import { getLearnerHeroMascotFrame } from "@/components/ui/abii-page-hero";
import { learnerHeroLayout, learnerHeroMobileArt } from "@/components/ui/learner-hero-layout";
import { LearnerPaginationSkeleton } from "@/components/ui/learner-pagination";
import { UploadSkeleton } from "./import/skeletons";
import { WorkflowSteps } from "./import/steps";
import { actions, importGrid, pasteCanvas, utility } from "./import/layout";
import { FLASHCARDS_PAGE_SIZE, MATERIALS_PAGE_SIZE } from "@/lib/subjects/workspace";
import { FolderCardFrame, TopicDeck } from "./workspace-card-frames";
import { collectionGrid, compactTopicAction, editorCanvasClass, editorSideClass, materialCard, materialCardAction, materialCardFooter, toolbarClass, workspaceClass, writingAreaClass } from "./workspace-layout";

type Kind = keyof typeof collectionGrid | "flashcards" | "editor" | "import" | "paste";
const bar = (className: string) => <SkeletonBlock className={`rounded-lg ${className}`} />;
const mascot = "/dashboard-hero/my-subjects.png";
const frame = getLearnerHeroMascotFrame(mascot);

function CollectionCard({ kind }: { kind: Exclude<Kind, "editor" | "import" | "paste"> }) {
  if (kind === "folders") return <FolderCardFrame loading>
    {bar("h-5 w-2/3 @[56rem]:h-6")}
    <div className="flex items-center justify-between gap-2">{bar("h-3 w-1/3")}{bar("size-11 shrink-0")}</div>
  </FolderCardFrame>;
  if (kind === "flashcards") return <div className="space-y-5 rounded-xl border border-border bg-surface p-4 sm:p-5" data-skeleton-flashcard>
    <div className="flex items-center justify-between gap-2 border-b border-border pb-3">{bar("h-4 w-20")}<div className="flex gap-1">{bar("size-11")}{bar("size-11")}{bar("size-11")}</div></div>
    {bar("h-4 w-4/5")}{bar("h-14 w-full bg-secondary-surface")}
  </div>;
  const topic = kind === "topics";
  const title = <div className="space-y-[0.3em]">{bar("h-[1em] w-[90%]")}{bar("h-[1em] w-2/3")}</div>;
  return <div className={`${materialCard.shell} ${materialCard.surface} ${topic ? materialCard.topicShell : ""}`}>
    {topic ? <>
      <TopicDeck loading>{bar("size-11")}</TopicDeck>
      <div className={`${materialCard.topicContent} ${materialCard.title} ${materialCard.topicTitle}`}>{title}</div>
    </> : <>
      <div className={materialCard.subjectHeader}>{bar(materialCard.subjectIcon)}{bar("size-11")}</div>
      <div className={materialCard.subjectContent}>
        {bar("mb-3 h-5 w-1/3")}
        <div className={materialCard.title}>{title}</div>
        {bar("mt-4 h-5 w-3/4")}
      </div>
    </>}
    <div className={materialCardFooter}>
      {topic ? <div className={materialCard.topicCount}>
        <div className={materialCard.topicValue}>{bar("h-[1em] w-8")}</div>
        {bar("mt-1 h-[1em] w-[5ch]")}
      </div> : <div className="space-y-1.5">{bar("h-3 w-19 max-w-full")}{bar("h-4 w-12")}</div>}
      {bar(`${materialCardAction} ${topic ? compactTopicAction : ""}`)}
    </div>
  </div>;
}

export function WorkspaceSkeleton({ kind, tabs, crumbs = 0, count, enumeration, customChoices }: {
  kind: Kind;
  tabs?: "library" | "subject";
  crumbs?: number;
  count?: number;
  enumeration?: boolean;
  customChoices?: boolean;
}) {
  const pageSize = kind === "flashcards" ? FLASHCARDS_PAGE_SIZE : MATERIALS_PAGE_SIZE;
  return <SkeletonRegion label="Loading study workspace" className={workspaceClass}>
    {crumbs > 0 && <div aria-hidden="true" data-skeleton-section="breadcrumb" className="flex items-center gap-2">
      {bar("size-11 sm:hidden")}
      {Array.from({ length: crumbs }, (_, index) => <div key={index} className="hidden sm:block">{bar("h-4 w-20")}</div>)}
    </div>}
    <div data-skeleton-section="hero" style={learnerHeroMobileArt(mascot, frame.width, frame.height)}
      className={`relative grid min-h-[180px] overflow-hidden rounded-2xl border bg-secondary-surface sm:min-h-[240px] sm:grid-cols-[3fr_2fr] sm:rounded-[20px] lg:min-h-[280px] ${learnerHeroLayout.border} ${learnerHeroLayout.grid}`}>
      <div className={`flex flex-col justify-center gap-3 p-4 sm:p-6 lg:p-8 ${learnerHeroLayout.copy}`}>
        {bar("h-3 w-2/5 " + learnerHeroLayout.eyebrowBar)}{bar("h-7 w-4/5 sm:h-9 " + learnerHeroLayout.headingBar)}{bar("h-3 w-4/5 " + learnerHeroLayout.descriptionBar)}
      </div>
      <div className={`flex items-end justify-end sm:pr-6 lg:pr-8 ${learnerHeroLayout.art}`}>
        {bar("aspect-[926/1184] sm:w-[min(100%,10.5rem)] lg:w-[min(100%,12.25rem)] rounded-t-full bg-border " + learnerHeroLayout.frame)}
      </div>
    </div>
    <div className="@container min-w-0 space-y-5">
      {tabs && <div data-skeleton-section="tabs" className="flex flex-wrap justify-between gap-2 border-b border-border">
        <div className="flex gap-4">{bar("h-11 w-16")}{bar("h-11 w-24")}</div>
        {tabs === "subject" && <div className="flex gap-2 pb-2">{bar("h-11 w-28")}{bar("size-11")}</div>}
      </div>}
      {kind === "import" || kind === "paste" ? <div className={importGrid}>
        <WorkflowSteps paste={kind === "paste"} active={0} loading />
        {kind === "import" ? <UploadSkeleton /> : <div className={utility}>
          <div className="flex flex-wrap items-center justify-between gap-2">{bar("h-7 w-44")}{bar("h-11 w-30")}</div>
          {bar("h-5 w-2/3")}<div className={pasteCanvas} />
          <div className="flex items-center justify-between">{bar("h-4 w-34")}{bar("h-11 w-16")}</div>
          {bar("h-11 w-36")}
          <div className={actions}>{bar("h-11 @[32rem]:w-44")}{bar("h-11 @[32rem]:w-24")}</div>
        </div>}
      </div> : kind === "editor" ? <>
        <div className="space-y-2">{bar("h-6 w-40")}{bar("h-4 w-28")}</div>
        <div className="grid gap-4 @[36rem]:grid-cols-2"><div className="space-y-2">{bar("h-4 w-12")}{bar("h-11 w-full")}</div><div className="space-y-2">{bar("h-4 w-28")}{bar("h-11 w-full")}</div></div>
        <div data-writing-canvas-skeleton className={editorCanvasClass}>
          {[0, 1].map(side => <div key={side} className={editorSideClass}>{bar("h-3 w-12")}{bar("h-5 w-24")}<div className={`${writingAreaClass} space-y-4`}>{bar("h-4 w-3/4")}{side === 1 && enumeration && <>{bar("h-4 w-2/3")}{bar("h-5 w-24")}</>}</div></div>)}
        </div>
        {!enumeration && <div className="space-y-3" data-skeleton-section="choice-options">
          {bar("h-5 w-40")}
          <div className="grid gap-2 @[36rem]:grid-cols-2">{bar("h-14 w-full")}{bar("h-14 w-full")}</div>
          {customChoices && [0, 1, 2, 3].map(index => <div key={index}>{bar("h-11 w-full")}</div>)}
        </div>}
        <div className="space-y-2 py-2">{bar("h-4 w-36")}{bar("h-3 w-48 max-w-full")}</div>
        <div className="grid grid-cols-[2fr_3fr] gap-2 @[36rem]:flex @[36rem]:justify-end">{bar("h-11 @[36rem]:w-24")}{bar("h-11 @[36rem]:w-36")}</div>
      </> : <>
        {!tabs && bar("h-6 w-24")}
        <div data-skeleton-section="collection-toolbar" className={toolbarClass}>
          {bar(kind === "flashcards" && !tabs ? "h-11 w-full @[34rem]:w-auto @[34rem]:flex-[1_1_12rem]" : "h-11 w-full @[34rem]:w-auto @[34rem]:flex-1")}
          {bar("h-11 min-w-28 flex-1 @[34rem]:flex-none")}
          {((kind === "subjects" && tabs === "library") || (kind === "flashcards" && tabs === "subject")) && bar("h-11 min-w-28 flex-1 @[34rem]:flex-none")}
          {kind === "flashcards" && !tabs && bar("h-11 w-28")}
          {kind === "flashcards" && !tabs ? bar("h-11 w-full @[34rem]:w-45") :
            bar(kind === "flashcards" ? "h-11 w-full @[34rem]:w-28" : "h-11 w-28")}
        </div>
        <div data-skeleton-section="collection" className={kind === "flashcards" ? "space-y-4" : collectionGrid[kind]}>
          {Array.from({ length: Math.min(count ?? pageSize, pageSize) }, (_, index) => <CollectionCard key={index} kind={kind} />)}
        </div>
        {(count === undefined || count > pageSize) && <LearnerPaginationSkeleton />}
      </>}
    </div>
  </SkeletonRegion>;
}
