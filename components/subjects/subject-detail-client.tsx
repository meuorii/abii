"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { TypeProgress } from "@/lib/quiz/types";
import { MasteryPills } from "@/components/review/review-setup";
import { useToast } from "@/components/ui/toast-provider";
import { Modal, modalCancelClass, modalPrimaryClass, modalDangerClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";
import { FlashcardEditorModal, type EditableFlashcard } from "@/components/subjects/flashcard-editor-modal";
import { PaginatedCollection } from "@/components/ui/paginated-collection";
import { FlashcardStudioRows } from "@/components/subjects/flashcard-studio-rows";
import { Pencil, Search, Layers3, Plus, BookOpen, Clock3, ArrowRight, ChartNoAxesColumn, Settings, Check, Sparkles } from "lucide-react";
import { parseEnumeration } from "@/lib/quiz/normalize";
import { TopicsSection } from "@/components/subjects/topics-section";
import { MasteryProgressBar } from "@/components/progress/mastery-progress-bar";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/motion/scroll-reveal";
import { StudyStatistics } from "@/components/subjects/study-statistics";
import { CreditCard } from "lucide-react";
import { LearnerStatCard } from "@/components/ui/learner-stat-card";
import { Mascot } from "@/components/ui/mascot";

type FlashcardItem = EditableFlashcard;
export type SubjectDetailData = {
  id: string; name: string; flashcardCount: number; reviewedCount: number; masteredCount: number; dueCount: number;
  progress: number; usableCount: number; completedRequirements: number; totalRequirements: number; typeMastery: TypeProgress; correctCount: number; wrongCount: number; cards: FlashcardItem[]; topics: { id: string; name: string; progress: number; mastered: number; total: number }[];
};
type Tab = "topics" | "flashcards" | "progress" | "settings";
type FlashcardKindFilter = "all" | "standard" | "items";


export function SubjectDetailClient({ initialData }: { initialData: SubjectDetailData }) {
  const [data, setData] = useState(initialData);
  const [tab, setTab] = useState<Tab>("topics");
  const [query, setQuery] = useState("");
  const [topicFilter, setTopicFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState<FlashcardKindFilter>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [updateOpen, setUpdateOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<FlashcardItem | null>(null);
  const [viewingCard, setViewingCard] = useState<FlashcardItem | null>(null);
  const [deletingCard, setDeletingCard] = useState<FlashcardItem | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [newName, setNewName] = useState(initialData.name);
  const [savingSettings, setSavingSettings] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => { setData(initialData); setNewName(initialData.name); }, [initialData]);

  const filteredCards = useMemo(() => data.cards.filter((card) => {
    const matchesText = `${card.question} ${card.answer} ${card.hint} ${card.topicName ?? ""}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
    return matchesText && (topicFilter === "all" || (topicFilter === "unassigned" ? !card.topicId : card.topicId === topicFilter)) && (typeFilter === "all" || card.flashcardType === typeFilter);
  }), [data.cards, query, topicFilter, typeFilter]);

  function savedCard(card: FlashcardItem, resetMastery: boolean) {
    const exists = data.cards.some((current) => current.id === card.id);
    setData((current) => ({ ...current, cards: exists ? current.cards.map((item) => item.id === card.id ? card : item) : [card, ...current.cards], flashcardCount: exists ? current.flashcardCount : current.flashcardCount + 1, reviewedCount: resetMastery ? Math.max(0, current.reviewedCount - 1) : current.reviewedCount }));
    setModalOpen(false); setEditingCard(null); setQuery(""); router.refresh();
  }

  async function deleteFlashcard() {
    if (!deletingCard) return;
    setSavingSettings(true);
    try {
      const response = await fetch(`/api/subjects/${data.id}/flashcards/${deletingCard.id}`, { method: "DELETE" });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "Could not delete flashcard.");
      setData((current) => ({ ...current, cards: current.cards.filter((card) => card.id !== deletingCard.id), flashcardCount: Math.max(0, current.flashcardCount - 1), reviewedCount: deletingCard.reviewed ? Math.max(0, current.reviewedCount - 1) : current.reviewedCount }));
      toast({ kind: "success", title: "Flashcard deleted", message: "Its review history was also removed." }); setDeletingCard(null); router.refresh();
    } catch (cause) { toast({ kind: "error", title: "Could not delete flashcard", message: cause instanceof Error ? cause.message : "Please try again." }); }
    finally { setSavingSettings(false); }
  }

  async function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newName.trim()) { setError("Subject name can’t be empty."); toast({ kind: "error", title: "Subject name required", message: "Enter a subject name before saving." }); return; }
    setSavingSettings(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/subjects/${data.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newName.trim() }) });
      const result = await response.json() as { name?: string; error?: string };
      if (!response.ok || !result.name) { const message = result.error || "Could not update the subject."; setError(message); toast({ kind: "error", title: "Couldn’t update subject", message }); return; }
      setData((current) => ({ ...current, name: result.name! }));
      setNewName(result.name);
      setUpdateOpen(false);
      setNotice("Subject name updated.");
      toast({ kind: "success", title: "Subject updated", message: "Your subject name has been saved." });
      router.refresh();
    } catch { setError("Could not connect. Please try again."); toast({ kind: "error", title: "Connection problem", message: "Your changes weren’t saved. Please try again." }); }
    finally { setSavingSettings(false); }
  }

  async function deleteSubject() {
setSavingSettings(true); setError("");
    try {
      const response = await fetch(`/api/subjects/${data.id}`, { method: "DELETE" });
      const result = await response.json() as { error?: string };
      if (!response.ok) { const message = result.error || "Could not delete the subject."; setError(message); toast({ kind: "error", title: "Couldn’t delete subject", message }); return; }
      setDeleteOpen(false);
      toast({ kind: "success", title: "Subject deleted", message: `${data.name} and its flashcards were deleted.` });
      router.push("/subjects");
      router.refresh();
    } catch { setError("Could not connect. Please try again."); toast({ kind: "error", title: "Connection problem", message: "The subject wasn’t deleted. Please try again." }); }
    finally { setSavingSettings(false); }
  }

  return (
    <>
      <StudyStatistics label={`${data.name} statistics`} columns={4} items={[
        { label: "Topics", value: data.topics.length, icon: BookOpen },
        { label: "Flashcards", value: data.flashcardCount, icon: CreditCard },
        { label: "Due for Review", value: data.dueCount, icon: Clock3 },
        { label: "Overall Mastery", value: `${data.progress}%`, detail: `${data.masteredCount} mastered`, icon: Sparkles, progress: data.progress },
      ]} />
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border" data-testid="subject-content-toolbar">
        <div className="flex min-w-0 items-center gap-1 overflow-x-auto" role="tablist" aria-label="Subject sections">
        {([ ["topics", BookOpen, "Topics"], ["flashcards", Layers3, "All Flashcards"], ["progress", ChartNoAxesColumn, "Progress"], ["settings", Settings, "Settings"] ] as const).map(([value, Icon, label]) => (
          <button key={value} type="button" role="tab" aria-selected={tab === value} onClick={() => { setTab(value); setError(""); setNotice(""); }} className={`inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-xs font-semibold transition-colors sm:px-4 sm:text-sm ${tab === value ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground"} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-hover`}><Icon aria-hidden="true" className="h-4 w-4" />{label}</button>
        ))}
        </div>
      </div>

      {tab === "topics" && <TopicsSection subjectId={data.id} />}

      {notice && <p role="status" className="rounded-xl border border-success bg-success-bg px-4 py-3 text-sm text-success-text">{notice}</p>}
      {error && <p role="alert" className="rounded-xl border border-border bg-error-bg px-4 py-3 text-sm text-error-text">{error}</p>}

      {tab === "flashcards" && <div data-testid="subject-flashcards-workspace" className="space-y-4">
        <header className="flex min-w-0 flex-wrap items-end justify-between gap-3">
          <div><h2 id="flashcards-heading" className="text-lg font-bold tracking-[-0.035em] text-foreground">All Flashcards</h2><p className="mt-1 text-sm text-muted">Manage your questions and review your knowledge.</p></div>
          <p className="shrink-0 text-sm font-semibold tabular-nums text-muted">{data.flashcardCount} {data.flashcardCount === 1 ? "flashcard" : "flashcards"}</p>
        </header>
        <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-12">
          <section data-testid="subject-overview-panel" className="min-w-0 space-y-4 rounded-[17px] border border-border bg-surface p-4 sm:p-5 xl:col-span-8" aria-labelledby="subject-overview-heading">
            <div className="flex items-center justify-between gap-2"><h3 id="subject-overview-heading" className="text-base font-semibold text-foreground">Subject Overview</h3><button type="button" onClick={() => setTab("settings")} className="text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">Edit</button></div>
            <div data-testid="subject-summary-grid" className="grid min-w-0 grid-cols-4 gap-3 sm:grid-cols-8">
              <article data-testid="subject-flashcard-stat" className="col-span-2 min-w-0 rounded-xl bg-background p-3"><div className="flex min-w-0 items-center gap-2 text-muted"><BookOpen aria-hidden="true" className="size-4 shrink-0 text-primary"/><span className="min-w-0 break-words text-xs font-medium leading-4">Total flashcards</span></div><p className="mt-2 break-words text-3xl font-bold leading-9 tabular-nums text-foreground">{data.flashcardCount}</p></article>
              <article data-testid="subject-due-stat" className="col-span-2 min-w-0 rounded-xl bg-secondary-surface p-3"><div className="flex min-w-0 items-center gap-2 text-muted"><Clock3 aria-hidden="true" className="size-4 shrink-0 text-primary"/><span className="min-w-0 break-words text-xs font-medium leading-4">Due for review</span></div><p className="mt-2 break-words text-3xl font-bold leading-9 tabular-nums text-foreground">{data.dueCount}</p></article>
              <div data-testid="subject-mastery-group" className="col-span-4 min-w-0 rounded-xl bg-background p-3 sm:col-span-4"><div className="flex min-w-0 items-center justify-between gap-3"><p className="text-xs font-medium text-muted">Overall mastery</p><p data-testid="subject-overall-mastery" className="text-3xl font-bold leading-9 tabular-nums text-foreground">{Math.round(data.progress)}%</p></div><div className="mt-2"><MasteryProgressBar label="Overall mastery" ariaLabel={`${data.name} mastery progress`} progress={data.progress} showSummary={false} size="md" /></div><p className="mt-2 text-xs leading-4 text-muted">{data.masteredCount} of {data.flashcardCount} cards fully mastered</p></div>
              <section data-testid="subject-mode-mastery" className="col-span-4 min-w-0 border-t border-border pt-4 sm:col-span-8" aria-labelledby="subject-mode-mastery-heading"><div className="flex min-w-0 flex-col gap-3"><h4 id="subject-mode-mastery-heading" className="text-[13px] font-semibold leading-4 text-foreground">Mastery by quiz mode</h4><MasteryPills progress={data.typeMastery} showLabels labelOrientation="horizontal" className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4" /></div></section>
            </div>
          </section>
          <section data-testid="subject-review-reminder" className="flex min-w-0 flex-col rounded-[17px] border border-border bg-secondary-surface p-4 sm:p-5 xl:col-span-4">
            <h3 className="text-base font-semibold text-foreground">Review Reminder</h3>
            <div className="mt-2 flex min-w-0 items-center justify-between gap-3"><div className="min-w-0">{data.dueCount > 0 ? <p className="flex flex-wrap items-baseline gap-x-2 text-foreground"><span data-testid="subject-due-count" className="text-4xl font-bold leading-[44px] tabular-nums">{data.dueCount}</span><span className="text-sm font-semibold">{data.dueCount === 1 ? "card due" : "cards due"}</span></p> : <p className="text-2xl font-bold leading-8 text-foreground">{data.flashcardCount > 0 ? "All caught up!" : "Your first review starts here."}</p>}</div><Mascot state="review-reminder" size="md" className="size-24 shrink-0 sm:size-28" alt="" /></div>
            <p className="mt-2 text-sm leading-5 text-muted">{data.dueCount > 0 ? "A little practice today makes remembering easier tomorrow." : data.flashcardCount > 0 ? "Keep learning at your own pace." : "Add your first flashcard to begin reviewing."}</p>
            <div className="mt-4">{data.flashcardCount > 0 ? <a href={`/review/setup?subjectId=${data.id}`} className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover focus-visible:ring-offset-2">{data.dueCount > 0 ? "Start Review" : "Practice Again"}<ArrowRight aria-hidden="true" className="size-4" /></a> : <button type="button" onClick={() => data.topics.length ? setModalOpen(true) : setTab("topics")} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover focus-visible:ring-offset-2"><Plus aria-hidden="true" className="size-4" />{data.topics.length ? "Add Flashcard" : "Create a topic"}</button>}</div>
          </section>
        </div>
        <div role="group" aria-label="Flashcard search and filters" className="grid min-w-0 grid-cols-2 gap-3 xl:grid-cols-12">
          <ScrollReveal className="relative col-span-2 min-w-0 xl:col-span-5">
            <label htmlFor="flashcard-search" className="sr-only">Search flashcards</label><Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input id="flashcard-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search flashcards..." className="min-h-11 w-full rounded-xl border border-border bg-surface pl-10 pr-4 text-sm text-foreground outline-none placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary-hover/20" />
          </ScrollReveal>
          <label htmlFor="flashcard-topic-filter" className="sr-only">Filter by topic</label><select id="flashcard-topic-filter" value={topicFilter} onChange={(event) => setTopicFilter(event.target.value)} className="min-h-11 min-w-0 sm:col-span-1 xl:col-span-3 rounded-xl border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-hover/20"><option value="all">All Topics</option>{data.topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.name}</option>)}{data.cards.some((card) => !card.topicId) && <option value="unassigned">Unassigned (legacy)</option>}</select>
          <label htmlFor="flashcard-type-filter" className="sr-only">Filter by type</label><select id="flashcard-type-filter" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as FlashcardKindFilter)} className="min-h-11 min-w-0 sm:col-span-1 xl:col-span-2 rounded-xl border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-hover/20"><option value="all">All Types</option><option value="standard">Standard</option><option value="items">Enumeration</option></select>
          <button type="button" onClick={() => { setNotice(""); setError(""); if (data.topics.length) setModalOpen(true); else setTab("topics"); }} className="col-span-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover xl:col-span-2"><Plus aria-hidden="true" className="h-4 w-4" />{data.topics.length ? "Add Flashcard" : "Create a topic first"}</button>
        </div>
        <PaginatedCollection items={filteredCards} pageSize={10} itemLabel="flashcards" navigationLabel="Subject flashcard pagination">
          {pageCards => data.cards.length === 0 ? <div className="rounded-[20px] border border-dashed border-border bg-background px-5 py-8 text-center sm:py-10"><Mascot state="empty" size="md" className="mx-auto" /><h3 className="mt-2 text-lg font-bold tracking-[-0.03em] text-foreground">Your first flashcard starts here.</h3><p className="mt-1.5 text-sm text-muted">Add a question and start building your knowledge.</p><button type="button" onClick={() => data.topics.length ? setModalOpen(true) : setTab("topics")} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover focus-visible:ring-offset-2"><Plus aria-hidden="true" className="size-4" />{data.topics.length ? "Add Flashcard" : "Create a topic first"}</button></div> : filteredCards.length === 0 ? <div className="rounded-2xl border border-dashed border-border bg-surface px-5 py-10 text-center"><p className="font-semibold text-foreground">No flashcards match these filters.</p><p className="mt-1 text-sm text-muted">Try another search or clear the filters.</p><button type="button" onClick={() => { setQuery(""); setTopicFilter("all"); setTypeFilter("all"); }} className="mt-3 text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">Clear filters</button></div> : <section className="min-w-0" aria-labelledby="flashcards-heading"><FlashcardStudioRows cards={pageCards} onView={setViewingCard} onEdit={setEditingCard} onDelete={setDeletingCard} showTopicName /></section>}
        </PaginatedCollection>
      </div>}

      {tab === "progress" && <section aria-labelledby="progress-heading" className="abii-enter space-y-4"><div><h2 id="progress-heading" className="text-lg font-bold tracking-[-0.035em] text-foreground">Study Progress</h2><p className="mt-1 text-sm text-muted">A clear view of how much of this subject you’ve practiced.</p></div>
        <StaggerContainer className="grid min-w-0 grid-cols-1 items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-4"><StaggerItem index={0} className="h-full min-w-0"><LearnerStatCard label="Total flashcards" value={data.flashcardCount} detail="Cards in this subject" icon={CreditCard} /></StaggerItem><StaggerItem index={1} className="h-full min-w-0"><LearnerStatCard label="Reviewed cards" value={data.reviewedCount} detail="Reviewed at least once" icon={Check} dataTestId="subject-reviewed-count" /></StaggerItem><StaggerItem index={2} className="h-full min-w-0"><LearnerStatCard label="Due for review" value={data.dueCount} detail="Ready for another practice" icon={Clock3} /></StaggerItem><StaggerItem index={3} className="h-full min-w-0"><LearnerStatCard label="Mastered cards" value={`${data.masteredCount}/${data.flashcardCount}`} detail="Every type + Random, 3 correct in a row" icon={Sparkles} /></StaggerItem></StaggerContainer>
        <div className="rounded-[18px] border border-border bg-surface p-5 sm:p-6"><MasteryProgressBar label="Mastery" ariaLabel={`${data.name} mastery progress`} progress={data.progress} size="md" /><MasteryPills progress={data.typeMastery} size="md" className="mt-4 flex flex-wrap gap-3" /><div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-xl bg-success-bg p-4"><p className="text-xs text-success-text">Correct review results</p><p className="mt-1 text-2xl font-bold text-success-text">{data.correctCount}</p></div><div className="rounded-xl bg-error-bg p-4"><p className="text-xs text-error-text">Incorrect review results</p><p className="mt-1 text-2xl font-bold text-error-text">{data.wrongCount}</p></div></div></div>
        <section aria-labelledby="topic-mastery-heading" className="space-y-3"><div><h3 id="topic-mastery-heading" className="font-bold text-foreground">Topic mastery</h3><p className="mt-1 text-sm text-muted">Progress uses each topic’s existing mastery requirements.</p></div>{data.topics.length ? <div className="grid gap-3 sm:grid-cols-2">{data.topics.map((topic) => <article key={topic.id} className="min-w-0 rounded-2xl border border-border bg-surface p-4"><MasteryProgressBar label={topic.name} ariaLabel={`${topic.name} mastery progress`} progress={topic.progress} /><p className="mt-2 text-xs text-muted">{topic.mastered} of {topic.total} cards mastered</p></article>)}</div> : <p className="rounded-2xl border border-dashed border-border bg-surface p-5 text-sm text-muted">Add topics to see topic level mastery.</p>}</section>
      </section>}

      {tab === "settings" && <section aria-labelledby="settings-heading" className="abii-enter max-w-2xl space-y-4"><div><h2 id="settings-heading" className="text-lg font-bold tracking-[-0.035em] text-foreground">Subject Settings</h2><p className="mt-1 text-sm text-muted">Manage the name and data for this subject.</p></div>
        <div className="rounded-[18px] border border-border bg-surface p-5 sm:p-6"><p className="text-sm font-semibold text-foreground">{data.name}</p><button type="button" onClick={() => { setNewName(data.name); setUpdateOpen(true); }} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"><Pencil className="h-4 w-4"/>Rename Subject</button></div>
        <div className="rounded-[18px] border border-border bg-surface p-5 sm:p-6"><h3 className="font-bold text-foreground">Danger Zone</h3><p className="mt-1.5 text-sm leading-5 text-muted">Deleting this subject permanently removes its topics, study materials, review history, and active quiz sessions. Completed quiz snapshots are retained.</p><button type="button" disabled={savingSettings} onClick={() => setDeleteOpen(true)} className="mt-4 min-h-11 rounded-xl border border-primary bg-surface px-4 text-sm font-semibold text-primary hover:bg-secondary-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover disabled:opacity-50">{savingSettings ? "Working..." : "Delete Subject"}</button></div>
      </section>}
      <Modal open={updateOpen} onClose={() => { if (!savingSettings) setUpdateOpen(false); }} action="update" title="Edit Subject" description="Update the name students see when organizing and reviewing this subject." busy={savingSettings} footer={<><button type="button" disabled={savingSettings} onClick={() => setUpdateOpen(false)} className={modalCancelClass}>Cancel</button><button type="submit" form="update-subject-form" disabled={savingSettings} className={modalPrimaryClass}><ModalButtonContent loading={savingSettings} label="Save Changes" loadingLabel="Saving Changes…" /></button></>}><form id="update-subject-form" onSubmit={saveName}><label htmlFor="subject-name" className="block text-[13px] font-semibold">Subject Name *</label><input id="subject-name" value={newName} onChange={e=>setNewName(e.target.value)} maxLength={100} required className="mt-1.5 h-11 w-full rounded-xl border border-border px-3.5 text-sm"/>{error&&<p role="alert" className="mt-2 text-sm text-error-text">{error}</p>}</form></Modal>
      {deleteOpen && <Modal open onClose={() => { if (!savingSettings) setDeleteOpen(false); }} action="delete" title="Delete This Subject?" description="Deleting this subject removes its topics, study materials, review records, and active quiz sessions. Completed quiz history is kept." busy={savingSettings} alert footer={<><button type="button" disabled={savingSettings} onClick={() => setDeleteOpen(false)} className={modalCancelClass}>Cancel</button><button type="button" disabled={savingSettings} onClick={() => void deleteSubject()} className={modalDangerClass}><ModalButtonContent loading={savingSettings} label="Delete Subject" loadingLabel="Deleting Subject…" /></button></>}><div className="space-y-3"><div className="rounded-xl bg-background p-4"><p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Subject</p><p className="mt-1 break-words font-semibold text-foreground">{data.name}</p><p className="mt-1 text-sm text-muted">{data.flashcardCount} {data.flashcardCount === 1 ? "flashcard" : "flashcards"}</p></div></div></Modal>}
      {modalOpen && <FlashcardEditorModal subjectId={data.id} subjectName={data.name} topicOptions={data.topics} onCreateTopic={() => { setModalOpen(false); setTab("topics"); }} onClose={() => setModalOpen(false)} onSaved={savedCard} />}
      {editingCard && <FlashcardEditorModal subjectId={data.id} subjectName={data.name} topicOptions={data.topics} onCreateTopic={() => { setEditingCard(null); setTab("topics"); }} initial={editingCard} onClose={() => setEditingCard(null)} onSaved={savedCard} />}
      <Modal open={Boolean(viewingCard)} onClose={() => setViewingCard(null)} action="view" title="Flashcard Details" description="Review this flashcard's type, question, answer, and hint.">
        {viewingCard && <div className="space-y-3"><div className="rounded-xl border border-border p-4"><p className="text-xs font-semibold text-muted">Flashcard Type</p><p className="mt-1 text-sm">{viewingCard.flashcardType === "items" ? "Enumeration" : "Standard"}</p></div><div className="rounded-xl bg-background p-4"><p className="text-xs font-semibold">Topic</p><p className="mt-1 break-words text-sm">{viewingCard.topicName ?? "Unassigned (legacy)"}</p></div><div className="rounded-xl bg-background p-4"><p className="text-xs font-semibold">Question</p><p className="mt-1 whitespace-pre-wrap break-words text-sm">{viewingCard.question}</p></div><div className="rounded-xl bg-background p-4"><p className="text-xs font-semibold">{viewingCard.flashcardType === "items" ? "Enumeration Answers" : "Answer"}</p>{viewingCard.flashcardType === "items" ? <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm">{parseEnumeration(viewingCard.answer).map((item,index)=><li key={index} className="break-words">{item}</li>)}</ol> : <p className="mt-1 whitespace-pre-wrap break-words text-sm">{viewingCard.answer}</p>}</div>{viewingCard.hint && <div className="rounded-xl border border-border p-4"><p className="text-xs font-semibold">Hint</p><p className="mt-1 whitespace-pre-wrap break-words text-sm">{viewingCard.hint}</p></div>}</div>}
      </Modal>
      <Modal open={Boolean(deletingCard)} onClose={() => { if (!savingSettings) setDeletingCard(null); }} action="delete" title="Delete This Flashcard?" description="This flashcard, its saved review history, and references in active quiz sessions will be removed." alert busy={savingSettings} footer={<><button type="button" disabled={savingSettings} onClick={() => setDeletingCard(null)} className={modalCancelClass}>Cancel</button><button type="button" disabled={savingSettings} onClick={() => void deleteFlashcard()} className={modalDangerClass}><ModalButtonContent loading={savingSettings} label="Delete Flashcard" loadingLabel="Deleting Flashcard…" /></button></>}><div className="rounded-xl bg-background p-4"><p className="text-xs font-semibold">Question</p><p className="mt-1 break-words text-sm">{deletingCard?.question}</p></div></Modal>
    </>
  );
}


