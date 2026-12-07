
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { buttonClassNames } from "@/components/ui/button";
import type { FolderItem, SubjectItem } from "@/lib/subjects/workspace";
import { Options } from "./workspace-controls";

type Actions = Parameters<typeof Options>[0]["actions"];
const cardClass = "flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface p-3 @[34rem]:p-4";
const titleClass = "my-3 [overflow-wrap:anywhere] text-lg font-bold leading-tight text-foreground @[34rem]:text-xl";

export function FolderCard({ folder, actions }: { folder: FolderItem; actions: Actions }) {
  return <article className="relative flex h-full min-h-56 min-w-0 flex-col rounded-2xl bg-primary pt-20 @[34rem]:min-h-68 @[34rem]:pt-28 @[52rem]:min-h-74">
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-3 top-2 flex h-28 justify-center overflow-hidden @[34rem]:h-36">
      <svg viewBox="0 0 180 110" className="h-full max-w-full">
        <g transform="rotate(11 119 54)"><rect x="84" y="11" width="70" height="96" rx="6" className="fill-background stroke-border" /><path d="M96 27h45M96 39h38M96 51h42" className="stroke-border" strokeWidth="3" strokeLinecap="round" /></g>
        <g transform="rotate(-10 65 54)"><rect x="30" y="8" width="70" height="97" rx="6" className="fill-surface stroke-border" /><path d="M42 24h45M42 36h37M42 48h43M42 60h31" className="stroke-border" strokeWidth="3" strokeLinecap="round" /></g>
      </svg>
    </div>
    <div className="mt-auto flex min-h-24 flex-1 flex-col justify-end rounded-b-2xl bg-secondary-surface px-3 pb-3 pt-4 @[34rem]:px-4 @[34rem]:pb-4">
      <svg aria-hidden="true" viewBox="0 0 100 24" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-[3.8rem] h-5 @[34rem]:top-[5.8rem] w-full fill-secondary-surface"><path d="M0 24V6Q0 0 4 0H23Q27 0 32 9L40 22H100V24Z" /></svg>
      <h3 className={titleClass}><Link href={`/subjects/folders/${folder.id}`} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary-hover">{folder.name}</Link></h3>
      <div className="flex items-center justify-between gap-1"><p className="min-w-0 text-xs text-muted">{folder.subjectCount} {folder.subjectCount === 1 ? "subject" : "subjects"}</p>
        <Options label={`Options for ${folder.name}`} actions={actions} className="z-10 shrink-0" />
      </div>
    </div>
  </article>;
}

export function SubjectCard({ subject, folderName, options }: { subject: SubjectItem; folderName?: string; options: React.ReactNode }) {
  return <article className={`${cardClass} min-h-72`}>
    <div className="flex items-start justify-between gap-2">
      <span aria-hidden="true" className="grid size-12 place-items-center rounded-full border border-border bg-surface p-1"><span className="grid size-full place-items-center rounded-full bg-secondary-surface text-primary"><BookOpen className="size-5" /></span></span>
      {options}
    </div>
    {folderName && <p className="mt-4 [overflow-wrap:anywhere] text-xs text-muted">{folderName}</p>}
    <h3 className="my-3 [overflow-wrap:anywhere] text-2xl font-bold leading-tight text-foreground">{subject.name}</h3>
    <div className="mb-5 flex flex-wrap gap-2 text-xs text-muted">
      <span className="rounded-md bg-secondary-surface px-2 py-1.5">{subject.topicCount} {subject.topicCount === 1 ? "topic" : "topics"}</span>
      <span className="rounded-md bg-secondary-surface px-2 py-1.5">{subject.flashcardCount} {subject.flashcardCount === 1 ? "flashcard" : "flashcards"}</span>
    </div>
    <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3">
      <p className="min-w-0 text-xs text-muted">Study materials<strong className="block text-sm text-foreground">Subject</strong></p>
      <Link href={`/subjects/${subject.id}`} aria-label={`Open Subject: ${subject.name}`} className={buttonClassNames({ className: "shrink-0" })}>Open Subject</Link>
    </div>
  </article>;
}

export function TopicCard({ topic, subjectId, actions }: { topic: { id: string; name: string; flashcardCount: number }; subjectId: string; actions: Actions }) {
  return <article className={`${cardClass} min-h-60 @[34rem]:min-h-68`}>
    <div className="relative grid h-24 place-items-center rounded-xl bg-secondary-surface @[34rem]:h-32">
      <svg aria-hidden="true" viewBox="0 0 172 98" className="h-4/5 max-w-[76%]">
        <rect x="56" y="26" width="103" height="55" rx="6" transform="rotate(10 100 52)" className="fill-primary/65 stroke-border" />
        <g transform="rotate(-9 72 49)"><rect x="15" y="20" width="103" height="55" rx="6" className="fill-surface stroke-border" /><path d="M29 35h60M29 48h54M29 61h42" className="stroke-border" strokeWidth="4" strokeLinecap="round" /></g>
      </svg>
      <Options label={`Options for ${topic.name}`} actions={actions} className="absolute! right-1 top-1" />
    </div>
    <h3 className="my-3 [overflow-wrap:anywhere] text-xl font-bold leading-tight text-foreground @[21rem]:text-base @[34rem]:text-xl">{topic.name}</h3>
    <div className="mt-auto flex items-center justify-between gap-1 border-t border-border pt-3 @[34rem]:gap-3">
      <p className="min-w-0 text-[0.625rem] leading-tight text-muted @[34rem]:text-xs"><strong className="block break-all text-xl text-foreground @[34rem]:text-2xl">{topic.flashcardCount}</strong><span className="[overflow-wrap:anywhere]">Flashcards</span></p>
      <Link href={`/subjects/${subjectId}/topics/${topic.id}`} aria-label={`Open Topic: ${topic.name}`} className={buttonClassNames({ className: "shrink-0 whitespace-nowrap px-2! text-xs! @[34rem]:px-3! @[34rem]:text-sm!" })}>Open Topic</Link>
    </div>
  </article>;
}
