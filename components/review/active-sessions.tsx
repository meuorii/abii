"use client";

import { reviewSpacing } from "./review-layout";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Clock3, Play, Trash2 } from "lucide-react";
import Link from "next/link";
import { Button, buttonClassNames } from "@/components/ui/button";
import { Modal, modalCancelClass, modalDangerClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";
import { useToast } from "@/components/ui/toast-provider";
import { QUIZ_TYPE_LABELS, type QuizMode } from "@/lib/quiz/types";
import type { ActiveQuizSummary } from "@/lib/quiz/types";
import { StaggerContainer, StaggerItem } from "@/components/motion/scroll-reveal";

function relativeDate(value: string) {
  const age = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(age / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export function ActiveSessions({ sessions, loadFailed = false, onCountChange }: { sessions: ActiveQuizSummary[]; loadFailed?: boolean; onCountChange: (count: number) => void }) {
  const [items, setItems] = useState(sessions);
  const [discarding, setDiscarding] = useState<ActiveQuizSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingAction, setPendingAction] = useState<{ id: string; kind: "resume" | "discard" } | null>(null);
  const [error, setError] = useState("");
  const pending = useRef(false);
  useEffect(() => setItems(sessions), [sessions]);
  useEffect(() => onCountChange(items.length), [items.length, onCountChange]);
  const router = useRouter();
  const { toast } = useToast();
  async function resume(session: ActiveQuizSummary) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true); setPendingAction({ id: session.id, kind: "resume" }); setError("");
    try {
      const response = await fetch(`/api/quiz/${session.id}/resume`, { method: "POST" });
      const data = await response.json().catch(() => ({})) as { sessionId?: string; error?: string };
      if (!response.ok || !data.sessionId) {
        const message = data.error ?? "This quiz could not be resumed.";
        if (response.status === 404) { setItems(current => current.filter(item => item.id !== session.id)); router.refresh(); }
        setError(message);
        toast({ kind: "error", title: "Could not resume quiz", message });
        return;
      }
      router.push(`/review/quiz/${data.sessionId}`);
    } catch { setError("Could not connect. Your saved quiz answers are unchanged."); }
    finally { pending.current = false; setBusy(false); setPendingAction(null); }
  }
  async function discard() {
    if (!discarding || pending.current) return;
    pending.current = true;
    setError("");
    setBusy(true); setPendingAction({ id: discarding.id, kind: "discard" });
    try {
      const response = await fetch(`/api/quiz/${discarding.id}`, { method: "DELETE" });
      const data = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "This quiz could not be discarded.");
      setItems((current) => current.filter((item) => item.id !== discarding.id)); setDiscarding(null);
      toast({ kind: "success", title: "Quiz discarded", message: "Submitted answers remain in your study history." }); router.refresh();
    } catch (cause) { toast({ kind: "error", title: "Could not discard quiz", message: cause instanceof Error ? cause.message : "Please try again." }); }
    finally { pending.current = false; setBusy(false); setPendingAction(null); }
  }
  return <>
    <section aria-label="Continue Learning" className={`min-w-0 ${reviewSpacing.insetTop} ${reviewSpacing.stack}`}>
      {error && <p role="status" className={`rounded-xl border border-border bg-background text-sm text-error-text ${reviewSpacing.panel}`}>{error}</p>}
      {loadFailed ? <div role="status" className={`flex flex-wrap items-center justify-center rounded-xl bg-background text-center text-sm text-muted ${reviewSpacing.panel} ${reviewSpacing.buttons}`}>Your unfinished sessions couldn’t load. <Button variant="ghost" onClick={() => router.refresh()}>Try again</Button></div> : items.length ? <StaggerContainer className="divide-y divide-border">{items.map((session, index) => <StaggerItem key={session.id} index={index} revealOnFocus preserveShownOnReconfigure><article className={`min-w-0 ${reviewSpacing.insetTop} pb-4`}>
        <h3 className="[overflow-wrap:anywhere] text-sm font-bold text-foreground">{session.subjectName}</h3><p className="mt-2 [overflow-wrap:anywhere] text-xs text-muted">{session.scope === "all" ? "All Topics" : session.topicName ?? (session.scope === "subject" ? "All Topics" : "Topic")}</p>
        <p className={`${reviewSpacing.heading} text-xs font-semibold text-primary`}>{QUIZ_TYPE_LABELS[session.type as QuizMode]} · Round {session.currentRound}</p>
        <div className="mt-4 flex items-center justify-between gap-3 text-xs"><span className="text-muted">{session.readyToFinish ? "Ready to finish" : "Questions answered"}</span><span className="font-bold tabular-nums text-foreground">{session.progress}%</span></div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-border" role="progressbar" aria-label="Quiz completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={session.progress}><div className="h-full rounded-full bg-primary" style={{ width: `${session.progress}%` }} /></div>
        <div className="mt-2 flex justify-between gap-2 text-[11px] text-muted"><span>{session.answeredCount} of {session.totalQuestions} answered</span><span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" aria-hidden="true" />{relativeDate(session.lastActivityAt)}</span></div>
        <div className={`mt-auto flex flex-wrap items-center ${reviewSpacing.insetTop} ${reviewSpacing.buttons}`}><Button type="button" size="sm" disabled={busy} onClick={() => void resume(session)} className={`${reviewSpacing.primary} rounded-full`}><Play className="h-3.5 w-3.5" aria-hidden="true" />{pendingAction?.id === session.id && pendingAction.kind === "resume" ? "Resuming Quiz…" : "Resume Quiz"}</Button><Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => setDiscarding(session)} className="min-h-11 rounded-full"><Trash2 className="h-3.5 w-3.5" aria-hidden="true" />Discard</Button></div>
      </article></StaggerItem>)}</StaggerContainer> : <div className={`flex flex-col items-start justify-center rounded-xl bg-background sm:flex-row sm:items-center ${reviewSpacing.panel} ${reviewSpacing.groups}`}><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-secondary-surface text-primary"><BookOpen className="h-4 w-4" aria-hidden="true" /></span><div className="min-w-0 flex-1"><p className="font-semibold text-foreground">No unfinished sessions</p><p className="mt-1 text-sm text-muted">Your in-progress quizzes will appear here.</p></div><Link href="/review/setup" className={buttonClassNames({ variant: "outline", size: "sm", className: "min-h-11 shrink-0 rounded-full" })}>Start New Quiz</Link></div>}
    </section>
    <Modal presentation="editorial" open={Boolean(discarding)} onClose={() => !busy && setDiscarding(null)} action="delete" title="Discard this unfinished quiz?" description="This will remove the unfinished session." busy={busy} alert footer={<><button type="button" disabled={busy} onClick={() => setDiscarding(null)} className={modalCancelClass}>Keep Session</button><button type="button" disabled={busy} onClick={() => void discard()} className={modalDangerClass}><ModalButtonContent loading={busy} label="Discard Quiz" loadingLabel="Discarding Quiz…" /></button></>}><p className="text-sm leading-6 text-muted">Answers you already submitted will remain in your study history.</p></Modal>
  </>;
}
