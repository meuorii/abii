import { ArrowDown, ArrowRight, FolderOpen } from "lucide-react";

export function TransferLocation({ kind, name, parentName, current, value, onChange, id, options }: { kind: "subject" | "topic"; name: string; parentName?: string; current: string; value: string; onChange: (value: string) => void; id: string; options: { id: string; name: string }[] }) {
  return <div className="space-y-5">
    <div><p className="text-xs font-semibold text-muted">Selected {kind}</p><p className="mt-1 break-words text-lg font-semibold text-foreground">{name}</p>{parentName && <p className="mt-1 break-words text-sm text-muted">{parentName}</p>}</div>
    <div className="space-y-3 border-t border-border pt-5"><h3 className="text-sm font-semibold text-foreground">Folder location</h3><div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-end sm:gap-4">
      <div className="min-w-0"><p className="mb-2 text-sm font-semibold">From</p><div className="flex min-h-[72px] items-center gap-2 rounded-xl border border-border bg-background p-3"><FolderOpen aria-hidden="true" className="size-5 shrink-0 text-muted"/><span className="min-w-0 break-words text-sm">{current}</span></div></div>
      <div className="flex justify-center text-primary sm:pb-6"><ArrowDown aria-hidden="true" className="size-5 sm:hidden"/><ArrowRight aria-hidden="true" className="hidden size-5 sm:block"/></div>
      <label htmlFor={id} className="block min-w-0 text-sm font-semibold">To<span className="relative mt-2 block"><FolderOpen aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-primary"/><select id={id} value={value} onChange={event => onChange(event.target.value)} className="min-h-[72px] w-full min-w-0 rounded-xl border border-border bg-secondary-surface pl-10 pr-3 text-sm font-normal text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover"><option value="">Unfiled {kind === "subject" ? "Subjects" : "Topics"}</option>{options.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}</select></span></label>
    </div></div>
    <div className="rounded-xl bg-background p-4 text-sm leading-6 text-muted"><p className="font-semibold text-foreground">Your learning materials stay together.</p><p>{kind === "subject" ? "Topics, flashcards, and study progress remain with this subject." : "Flashcards and study progress remain with this topic."}</p></div>
  </div>;
}
