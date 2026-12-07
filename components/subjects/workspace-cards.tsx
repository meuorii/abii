
"use client";

import type { PointerEvent, ReactNode } from "react";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { StaggerItem } from "@/components/motion/scroll-reveal";
import { buttonClassNames } from "@/components/ui/button";
import type { FolderItem, SubjectItem } from "@/lib/subjects/workspace";
import { FolderCardFrame, TopicDeck } from "./workspace-card-frames";
import { Options } from "./workspace-controls";
import { compactTopicAction, materialActionPress, materialCard, materialCardAction, materialCardElevation, materialCardFooter } from "./workspace-layout";

type Actions = Parameters<typeof Options>[0]["actions"];
const bookMotion = "motion-safe:transition-[rotate,scale] motion-safe:duration-[340ms] motion-safe:ease-[cubic-bezier(.2,.8,.25,1.12)] motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-data-[card-hover]/material:-rotate-9 motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-data-[card-hover]/material:scale-[1.07]";

function markHover({ currentTarget, pointerType, buttons }: PointerEvent<HTMLDivElement>) {
  currentTarget.toggleAttribute("data-card-hover", pointerType === "mouse" || (pointerType === "pen" && buttons === 0));
}

function clearHover({ currentTarget }: PointerEvent<HTMLDivElement>) {
  currentTarget.removeAttribute("data-card-hover");
}

export function MaterialCardItem({ index, children }: { index: number; children: ReactNode }) {
  return <StaggerItem index={index} revealOnFocus preserveShownOnReconfigure
    className="relative [@media(hover:hover)_and_(pointer:fine)]:has-[[data-card-hover]]:z-10 focus-within:z-20! has-[[data-options-open]]:z-20!">
    <div className="group/material h-full" onPointerEnter={markHover} onPointerMove={markHover}
      onPointerLeave={clearHover} onPointerCancel={clearHover}
      onPointerDown={event => { if (event.pointerType === "touch") clearHover(event); }}>
      {children}
    </div>
  </StaggerItem>;
}

export function FolderCard({ folder, actions }: { folder: FolderItem; actions: Actions }) {
  return <FolderCardFrame link={<Link data-card-action="folder" href={`/subjects/folders/${folder.id}`} aria-label={folder.name}
    className="absolute inset-0 z-20 rounded-[inherit] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover" />}>
    <h3 className={`${materialCard.title} @[22rem]:@max-[34rem]:text-[1.0625rem] @[56rem]:text-[1.625rem]`}>{folder.name}</h3>
    <div className="flex items-center justify-between gap-2">
      <p className="min-w-0 [overflow-wrap:anywhere] text-sm text-muted @[22rem]:@max-[34rem]:text-xs">{folder.subjectCount} {folder.subjectCount === 1 ? "subject" : "subjects"}</p>
      <Options label={`Options for ${folder.name}`} actions={actions} className="pointer-events-auto shrink-0" />
    </div>
  </FolderCardFrame>;
}

export function SubjectCard({ subject, folderName, options }: { subject: SubjectItem; folderName?: string; options: ReactNode }) {
  const topics = `${subject.topicCount} ${subject.topicCount === 1 ? "topic" : "topics"}`;
  const flashcards = `${subject.flashcardCount} ${subject.flashcardCount === 1 ? "flashcard" : "flashcards"}`;
  return <article className={`${materialCard.shell} ${materialCard.surface} ${materialCardElevation}`}>
    <div className={materialCard.subjectHeader}>
      <span aria-hidden="true" className={`${materialCard.subjectIcon} grid place-items-center border border-border bg-secondary-surface text-primary motion-safe:transition-colors motion-safe:duration-[340ms] [@media(hover:hover)_and_(pointer:fine)]:group-data-[card-hover]/material:bg-primary/20`}>
        <BookOpen className={`size-6 ${bookMotion}`} />
      </span>
      {options}
    </div>
    <div className={materialCard.subjectContent}>
      {folderName && <p className={`${materialCard.subjectMetadata} mb-3`}>{folderName}</p>}
      <h3 className={materialCard.title}>{subject.name}</h3>
      <p data-subject-metadata className={`${materialCard.subjectMetadata} mt-4`}>{topics} · {flashcards}</p>
    </div>
    <div className={materialCardFooter}>
      <p className="min-w-0 text-xs text-muted">Study materials<span className="block text-[0.9375rem] font-medium text-foreground">Subject</span></p>
      <Link data-card-action href={`/subjects/${subject.id}`} aria-label={`Open Subject: ${subject.name}`} className={buttonClassNames({ className: `${materialCardAction} ${materialActionPress} font-medium!` })}>Open Subject</Link>
    </div>
  </article>;
}

export function TopicCard({ topic, subjectId, actions }: { topic: { id: string; name: string; flashcardCount: number }; subjectId: string; actions: Actions }) {
  return <article className={`${materialCard.shell} ${materialCard.surface} ${materialCard.topicShell} ${materialCardElevation}`}>
    <TopicDeck>
      <Options label={`Options for ${topic.name}`} actions={actions} />
    </TopicDeck>
    <h3 className={`${materialCard.topicContent} ${materialCard.title} ${materialCard.topicTitle}`}>{topic.name}</h3>
    <div className={materialCardFooter}>
      <p className={materialCard.topicCount}><span className={materialCard.topicValue}>{topic.flashcardCount}</span>Flashcards</p>
      <Link data-card-action href={`/subjects/${subjectId}/topics/${topic.id}`} aria-label={`Open Topic: ${topic.name}`} className={buttonClassNames({ className: `${materialCardAction} ${compactTopicAction} ${materialActionPress} whitespace-nowrap font-medium!` })}>Open Topic</Link>
    </div>
  </article>;
}
