
"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, LockKeyhole, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LearnerNavigation } from "@/components/ui/learner-navigation";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { Modal, modalCancelClass, modalDangerClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";
import { useToast } from "@/components/ui/toast-provider";
import { notifyAchievementActivity } from "@/lib/badges/client-sync";
import { notifyStateChanged } from "@/components/notifications/notification-context";
import { ENUM_MAX_ITEMS, ENUM_MIN_ITEMS, MAX_ENUM_ITEM_LENGTH } from "@/lib/quiz/config";
import { createDraft, validateDraft, QUESTION_LIMIT, STANDARD_ANSWER_LIMIT, HINT_LIMIT, type Draft, type DraftField } from "@/lib/subjects/flashcard-draft";
import type { FlashcardItem, FolderOption } from "@/lib/subjects/workspace";
import { WorkspaceFrame } from "./workspace-frame";
import { TopicForm } from "./topics-section";
import { ExplanationTiming } from "./explanation-timing";
import { FlashcardChoicesFields } from "./flashcard-choices-fields";
import { controlClass, editorCanvasClass, editorSideClass, writingAreaClass } from "./workspace-layout";

type Crumb = { label: string; href?: string };
const writingField = "block w-full min-w-0 resize-y rounded-md bg-transparent text-base leading-relaxed text-foreground outline-none placeholder:text-muted focus-visible:ring-2 focus-visible:ring-primary-hover [field-sizing:content]";

export function FlashcardEditor({ subjectId, subjectName, initial, topicOptions, lockedTopic, destination, ancestry, skeleton }: {
  subjectId: string;
  subjectName: string;
  initial?: FlashcardItem;
  topicOptions: FolderOption[];
  lockedTopic?: FolderOption;
  destination: string;
  ancestry: Crumb[];
  skeleton: ReactNode;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [original] = useState(() => createDraft(initial, lockedTopic?.id));
  const [draft, setDraft] = useState(original);
  const [createdTopic, setCreatedTopic] = useState<FolderOption | null>(null);
  const [topicDialog, setTopicDialog] = useState(false);
  const [hintOpen, setHintOpen] = useState(Boolean(original.hint.trim() || original.explanation?.trim()));
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const leaving = useRef(false);
  const [leave, setLeave] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; field?: DraftField } | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const options = createdTopic && !topicOptions.some(item => item.id === createdTopic.id) ? [...topicOptions, createdTopic] : topicOptions;
  const dirty = JSON.stringify(original) !== JSON.stringify(draft);
  const heading = initial ? "Edit Flashcard" : "Create Flashcard";
  const submitLabel = initial ? "Save Changes" : heading;

  useEffect(() => {
    if (!dirty && !busy) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (leaving.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(anchor instanceof HTMLAnchorElement) || (anchor.target && anchor.target !== "_self") || anchor.hasAttribute("download") || anchor.href === location.href || !/^https?:$/.test(anchor.protocol)) return;
      event.preventDefault();
      if (!pending.current) setLeave(anchor.href);
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, busy]);

  function tryLeave(href = destination) {
    if (pending.current) return;
    if (dirty) setLeave(href);
    else router.push(href);
  }

  function discard() {
    if (!leave) return;
    const target = new URL(leave, location.href);
    leaving.current = true;
    setLeave(null);
    if (target.origin === location.origin) router.push(target.pathname + target.search + target.hash);
    else location.assign(target.href);
  }

  function change(patch: Partial<Draft>, field?: DraftField) {
    setDraft(current => ({ ...current, ...patch }));
    if (!error?.field || error.field === field || !field) setError(null);
  }

  function invalidProps(field: DraftField) {
    return {
      "data-editor-field": field,
      "aria-invalid": error?.field === field || undefined,
      "aria-describedby": error?.field === field ? "editor-error" : undefined,
    };
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const result = validateDraft(draft, options.map(topic => topic.id), initial);
    if ("error" in result) {
      setError({ field: result.field, message: result.error });
      if (result.field === "hint" || result.field === "explanation") setHintOpen(true);
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>(`[data-editor-field="${result.field}"]`)?.focus());
      return;
    }
    pending.current = true;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/subjects/${subjectId}/flashcards${initial ? `/${initial.id}` : ""}`, {
        method: initial ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...result.payload, choiceMode: result.payload.choiceMode ?? "automatic" }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.card) throw new Error(data.error || "Could not save the flashcard.");
      if (!initial) {
        notifyAchievementActivity();
        if (Array.isArray(data.newlyUnlockedBadges) && data.newlyUnlockedBadges.length) notifyStateChanged();
      }
      const moved = initial && initial.topicId !== draft.topicId;
      toast({
        kind: "success",
        title: moved ? "Flashcard moved" : initial ? "Flashcard updated" : "Flashcard created",
        message: data.masteryReset ? "Review history and mastery were reset because the study material changed." :
          moved ? "The flashcard kept its review history and mastery." : undefined,
      });
      router.replace(destination);
      router.refresh();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Try again.";
      setError({ message });
      toast({ kind: "error", title: "Could not save flashcard", message });
      pending.current = false;
      setBusy(false);
    }
  }

  const parent = { label: lockedTopic?.name ?? subjectName, onClick: () => tryLeave() };
  return <WorkspaceFrame eyebrow="Your flashcard workspace" lead={initial ? "Refine what you " : "Make learning "}
    accent={initial ? "remember." : "stick."} description={initial ? "Keep your flashcards accurate, clear, and ready for your next review." : "Turn what you learn into something you remember."}
    navigation={<LearnerNavigation items={[...ancestry, parent, { label: heading }]} back={{ ...parent, disabled: busy }} />} skeleton={skeleton}>
    <ScrollReveal preset="card" revealOnFocus>
    <form ref={form} onSubmit={submit} noValidate aria-busy={busy} className="space-y-5">
      <header>
        <h2 className="text-xl font-bold text-foreground sm:text-2xl">{heading}</h2>
        <p className="mt-1 [overflow-wrap:anywhere] text-sm text-muted">{subjectName}</p>
      </header>
      <fieldset disabled={busy} className="min-w-0 space-y-5">
        <div className="grid gap-4 @[36rem]:grid-cols-2 @[36rem]:items-end">
          <div className="min-w-0">
            <label htmlFor="editor-topic" className="mb-1.5 block text-sm font-semibold">Topic</label>
            {lockedTopic ? <div className="relative">
              <input id="editor-topic" readOnly value={lockedTopic.name} aria-describedby="editor-topic-locked" className={`${controlClass} w-full bg-background pr-10`} />
              <LockKeyhole aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <span id="editor-topic-locked" className="sr-only">Topic assignment is locked in this editor.</span>
            </div> :
              options.length ? <select id="editor-topic" required {...invalidProps("topic")} className={`${controlClass} w-full`} value={draft.topicId}
                onChange={event => change({ topicId: event.target.value }, "topic")}>
                <option value="">Choose a topic</option>{options.map(topic => <option key={topic.id} value={topic.id}>{topic.name}</option>)}
              </select> : <Button id="editor-topic" variant="outline" onClick={() => setTopicDialog(true)}><Plus aria-hidden="true" className="size-4" />Create Topic</Button>}
          </div>
          <fieldset className="min-w-0">
            <legend className="mb-1.5 text-sm font-semibold">Flashcard type</legend>
            <div className="grid grid-cols-2 rounded-xl border border-border bg-background p-0.5">
              {([{ value: "standard", label: "Standard" }, { value: "items", label: "Enumeration" }] as const).map(({ value, label }) =>
                <label key={value} className="min-w-0 cursor-pointer">
                  <input type="radio" name="flashcard-type" className="peer sr-only" value={value} checked={draft.type === value} onChange={() => change({ type: value })} />
                  <span className="flex min-h-11 items-center justify-center rounded-lg px-2 text-center text-sm font-semibold text-muted peer-checked:bg-secondary-surface peer-checked:text-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-primary-hover">{label}</span>
                </label>)}
            </div>
          </fieldset>
        </div>
        {!options.length && <p className="text-sm text-muted">Create a topic to assign your flashcard before saving.</p>}
        <div className={editorCanvasClass} data-writing-canvas>
          <section className={editorSideClass}>
            <p className="text-xs font-semibold text-muted">Front</p>
            <label htmlFor="editor-question" className="block text-lg font-bold">Question</label>
            <textarea id="editor-question" required {...invalidProps("question")} maxLength={QUESTION_LIMIT} value={draft.question}
              onChange={event => change({ question: event.target.value }, "question")} placeholder="Write your question…"
              className={`${writingField} ${writingAreaClass}`} />
          </section>
          <section className={editorSideClass}>
            <p className="text-xs font-semibold text-muted">Back</p>
            {draft.type === "standard" ? <>
              <label htmlFor="editor-answer" className="block text-lg font-bold">Answer</label>
              <textarea id="editor-answer" required {...invalidProps("answer")} maxLength={STANDARD_ANSWER_LIMIT} value={draft.answer}
                onChange={event => change({ answer: event.target.value }, "answer")} placeholder="Write your answer…"
                className={`${writingField} ${writingAreaClass}`} />
            </> : <>
              <h3 className="text-lg font-bold">Answers</h3>
              <div className={`${writingAreaClass} space-y-1`}>
                {draft.items.map((item, index) => <div key={index} className="flex min-w-0 items-center gap-2 border-b border-border">
                  <span aria-hidden="true" className="shrink-0 text-sm text-muted">{index + 1}.</span>
                  <input required aria-label={`Answer ${index + 1}`} {...invalidProps("items")} maxLength={MAX_ENUM_ITEM_LENGTH} value={item}
                    onChange={event => change({ items: draft.items.map((value, i) => i === index ? event.target.value : value) }, "items")}
                    placeholder="Write an answer…" className={`${writingField} min-h-11 flex-1`} />
                  <button type="button" aria-label={`Remove answer ${index + 1}`} disabled={draft.items.length <= ENUM_MIN_ITEMS}
                    className="grid size-11 shrink-0 place-items-center rounded-lg text-muted enabled:hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover disabled:opacity-40"
                    onClick={() => {
                      change({ items: draft.items.filter((_, i) => i !== index) }, "items");
                      requestAnimationFrame(() => form.current?.querySelectorAll<HTMLInputElement>('[data-editor-field="items"]')[Math.min(index, draft.items.length - 2)]?.focus());
                    }}><X aria-hidden="true" className="size-4" /></button>
                </div>)}
                <Button variant="ghost" disabled={draft.items.length >= ENUM_MAX_ITEMS} onClick={() => {
                  change({ items: [...draft.items, ""] }, "items");
                  requestAnimationFrame(() => form.current?.querySelectorAll<HTMLInputElement>('[data-editor-field="items"]')[draft.items.length]?.focus());
                }}><Plus aria-hidden="true" className="size-4" />Add answer</Button>
              </div>
            </>}
          </section>
        </div>
        {draft.type === "standard" && <FlashcardChoicesFields value={draft} change={patch => change(patch, "choices")} question={draft.question} answer={draft.answer} />}
        <div className="border-b border-border pb-3">
          <Button variant="ghost" aria-expanded={hintOpen} aria-controls="editor-hint-panel" onClick={() => setHintOpen(!hintOpen)}>
            <ChevronDown aria-hidden="true" className={`size-4 shrink-0 ${hintOpen ? "rotate-180" : ""}`} />
            <span className="grid gap-1 text-left">Learning support<span className="text-xs font-normal text-muted">Hint and explanation · Optional</span></span>
          </Button>
          <div id="editor-hint-panel" hidden={!hintOpen} className="mt-4 space-y-6">
            {(["hint", "explanation"] as const).map(field => <div key={field} className="space-y-2">
              <label htmlFor={"editor-" + field} className="flex justify-between gap-2 font-semibold">
                {field === "hint" ? "Hint" : "Explanation"}
                <span className="text-xs font-normal tabular-nums text-muted">{draft[field]?.length ?? 0}/{HINT_LIMIT}</span>
              </label>
              <p id={field + "-help"} className="text-sm leading-6 text-muted">{field === "hint" ? "Provide a short clue without revealing the answer." : "Explain the concept or method. Keep the answer out of pre-answer guidance."}</p>
              <textarea id={"editor-" + field} {...invalidProps(field)} aria-describedby={error?.field === field ? "editor-error" : field + "-help"}
                value={draft[field] ?? ""} onChange={event => change({ [field]: event.target.value }, field)}
                className={`${writingField} min-h-24 field-sizing-content px-3 py-2`} />
            </div>)}
            {draft.explanation?.trim() && <ExplanationTiming value={draft.explanationMode}
              change={explanationMode => change({ explanationMode }, "explanation")} disabled={busy} />}
          </div>
        </div>
      </fieldset>
      {error && <p id="editor-error" role="alert" className="rounded-xl bg-error-bg p-3 text-sm text-error-text">{error.message}</p>}
      <div className="grid grid-cols-[2fr_3fr] gap-2 @[36rem]:flex @[36rem]:justify-end">
        <Button variant="outline" disabled={busy} onClick={() => tryLeave()}>Cancel</Button>
        <Button type="submit" disabled={busy || !options.length}><ModalButtonContent loading={busy} label={submitLabel} loadingLabel="Saving…" /></Button>
      </div>
    </form>
    </ScrollReveal>
    {topicDialog && <TopicForm subjectId={subjectId} editor={{ mode: "create" }} onClose={() => setTopicDialog(false)} onSaved={topic => {
      setCreatedTopic(topic);
      change({ topicId: topic.id }, "topic");
      setTopicDialog(false);
      toast({ kind: "success", title: "Topic created", message: topic.name });
    }} />}
    {leave && <Modal presentation="editorial" open onClose={() => setLeave(null)} action="confirmation" alert title="Discard changes?"
      description="Your unsaved flashcard draft will be lost if you leave." footer={<>
        <button type="button" className={modalCancelClass} onClick={() => setLeave(null)}>Keep Editing</button>
        <button type="button" className={modalDangerClass} onClick={discard}>Discard Changes</button>
      </>}><p className="text-sm text-muted">Keep editing to return to your draft.</p></Modal>}
  </WorkspaceFrame>;
}
