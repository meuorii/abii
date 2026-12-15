"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { Button, buttonClassNames } from "@/components/ui/button";
import { Modal, modalCancelClass, modalDangerClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";
import { useToast } from "@/components/ui/toast-provider";
import { notifyAchievementActivity } from "@/lib/badges/client-sync";
import { notifyStateChanged } from "@/components/notifications/notification-context";
import type { Review, SaveResult } from "@/lib/smart-import/contract";
import { abandon, failure, generate, ImportFailure, preparePaste, reconnect, type Stage } from "./client";
import { actions, errorClass, heading, importGrid, utility } from "./layout";
import { ReviewList } from "./review";
import { ReviewSkeleton } from "./skeletons";
import { Processing, Upload } from "./upload";
import { ProcessingSkeleton, WorkflowSteps } from "./steps";
import { initialPaste, PasteEditor } from "./paste-editor";
import type { PasteFormat } from "@/lib/smart-import/paste-parser";
import { WorkspaceFrame } from "@/components/subjects/workspace-frame";

type Screen =
  | { kind: "upload" }
  | { kind: "processing"; file: File; stage: Stage; interruption: string }
  | { kind: "reconnecting"; file: File; stage: Stage }
  | { kind: "checking-paste" }
  | { kind: "returning" }
  | { kind: "error"; message: string; status: number }
  | { kind: "review"; review: Review };

type SaveState = "idle" | "pending" | "retry";

export function SmartImport({ topicId, topicName, destination, available, fileMB, paste = false, navigation, skeleton }: {
  topicId: string; topicName: string; destination: string; available: boolean; fileMB: number;
  paste?: boolean; navigation: ReactNode; skeleton: ReactNode;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [screen, setScreen] = useState<Screen>({ kind: "upload" });
  const [url, setUrl] = useState("");
  const [leave, setLeave] = useState<string | null>(null);
  const [discarding, setDiscarding] = useState(false);
  const [discardError, setDiscardError] = useState("");
  const [saving, setSaving] = useState<SaveState>("idle");
  const [pasteDraft, setPasteDraft] = useState(initialPaste);
  const [pasteError, setPasteError] = useState("");
  const [pasteSignIn, setPasteSignIn] = useState(false);
  const [fileSelected, setFileSelected] = useState(false);
  const work = useRef<AbortController | null>(null);
  const region = useRef<HTMLDivElement>(null);
  const processing = screen.kind === "processing" || screen.kind === "reconnecting";
  const dirty = processing || screen.kind === "review" || fileSelected || Boolean(paste && pasteDraft.text.trim());
  const leaving = useRef(false);
  const guarded = useRef(false);
  const last = useRef(screen.kind);

  useEffect(() => {
    if (leave !== null) return;
    if (last.current !== screen.kind && screen.kind !== "reconnecting") {
      region.current?.focus({ preventScroll: true });
      region.current?.scrollIntoView({ block: "start" });
    }
    last.current = screen.kind;
  }, [screen.kind, leave]);

  useEffect(() => () => { work.current?.abort(); }, []);

  useEffect(() => {
    if (!dirty) {
      if (guarded.current && history.state?.abiiImportGuard && !leaving.current) history.back();
      guarded.current = false;
      return;
    }
    const current = location.href;
    // Keep a same-page entry so the browser Back control can show the same confirmation as a link.
    function guard() {
      if (!history.state?.abiiImportGuard) history.pushState({ abiiImportGuard: true }, "", current);
      guarded.current = true;
    }
    guard();
    const ask = (href: string) => {
      if (saving === "idle" && !document.querySelector("[aria-modal=true]")) setLeave(href);
    };
    function back() {
      if (leaving.current || location.href !== current) return;
      guard();
      ask(destination);
    }
    function unload(event: BeforeUnloadEvent) {
      if (leaving.current) return;
      event.preventDefault();
      event.returnValue = "";
    }
    function click(event: MouseEvent) {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== "_self") || link.hasAttribute("download") || !/^https?:$/.test(link.protocol)) return;
      event.preventDefault();
      ask(link.href);
    }
    window.addEventListener("beforeunload", unload);
    window.addEventListener("popstate", back);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      window.removeEventListener("popstate", back);
      document.removeEventListener("click", click, true);
    };
  }, [dirty, destination, saving]);

  function reset() {
    setSaving("idle");
    setFileSelected(false);
    setUrl("");
    setScreen({ kind: "upload" });
    router.refresh();
  }

  async function discard() {
    if (leave === null || discarding || saving !== "idle") return;
    setDiscarding(true);
    setDiscardError("");
    work.current?.abort();
    work.current = null;
    try {
      if (url) await abandon(url);
    } catch (cause) {
      if (!(cause instanceof ImportFailure && [401, 403, 404, 410].includes(cause.status))) {
        const message = failure(cause);
        setDiscardError(message);
        if (screen.kind === "processing" || screen.kind === "reconnecting") setScreen({ ...screen, kind: "processing", interruption: message });
        toast({ kind: "error", title: "Could not confirm cancellation", message });
        setDiscarding(false);
        return;
      }
    }
    setDiscarding(false);
    setLeave(null);
    if (!leave) return reset();
    const target = new URL(leave, location.href);
    leaving.current = true;
    if (target.origin === location.origin) router.replace(target.pathname + target.search + target.hash);
    else location.assign(target.href);
  }

  function complete(result: SaveResult) {
    if (result.failed) {
      reportFailure(new ImportFailure(`${result.saved} saved, ${result.skipped} skipped and ${result.failed} not yet saved. Retry in the original review tab.`, 409));
      return;
    }
    const excluded = screen.kind === "review" ? screen.review.skipped + screen.review.duplicates : 0;
    leaving.current = true;
    setScreen({ kind: "returning" });
    if (result.saved) {
      notifyAchievementActivity();
      notifyStateChanged();
    }
    toast({
      kind: result.saved ? "success" : "info",
      title: result.saved ? "Flashcards imported" : "No new flashcards",
      message: `${result.saved} added to ${topicName}.${result.skipped + excluded ? ` ${result.skipped + excluded} skipped.` : ""}`,
    });
    router.replace(destination);
    router.refresh();
  }

  async function checkPaste(text: string, format: PasteFormat, excludeInvalid: boolean) {
    if (work.current) return;
    const controller = new AbortController();
    work.current = controller;
    const job = `/api${destination}/import?job=${crypto.randomUUID()}`;
    setPasteError("");
    setPasteSignIn(false);
    setUrl(job);
    setScreen({ kind: "checking-paste" });
    try {
      const review = await preparePaste(job, text, format, excludeInvalid,
        AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]));
      if (!controller.signal.aborted) setScreen({ kind: "review", review });
    } catch (cause) {
      if (controller.signal.aborted) return;
      setUrl("");
      setPasteError(failure(cause));
      setPasteSignIn(cause instanceof ImportFailure && cause.status === 401);
      setScreen({ kind: "upload" });
    } finally {
      if (work.current === controller) work.current = null;
    }
  }

  function reportFailure(cause: unknown) {
    const message = failure(cause);
    setScreen({ kind: "error", message, status: cause instanceof ImportFailure ? cause.status : 0 });
    toast({ kind: "error", title: "Import interrupted", message });
  }

  async function start(file: File, preferences: { hints: boolean; explanations: boolean; exam?: boolean }) {
    if (work.current) return;
    const controller = new AbortController();
    work.current = controller;
    const job = `/api${destination}/import?job=${crypto.randomUUID()}`;
    setUrl(job);
    const active = (stage: Stage) => {
      if (!controller.signal.aborted) setScreen({ kind: "processing", file, stage, interruption: "" });
    };
    setFileSelected(false);
    active("uploading");
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(115_000)]);
      const review = await generate(job, file, signal, active, preferences);
      if (!controller.signal.aborted) setScreen({ kind: "review", review });
    } catch (cause) {
      if (controller.signal.aborted) return;
      if (cause instanceof ImportFailure && cause.status) reportFailure(cause);
      else {
        const interruption = "Connection interrupted. Reconnect to check this import before trying again.";
        setScreen(previous => previous.kind === "processing" ? { ...previous, interruption } : previous);
        toast({ kind: "error", title: "Import interrupted", message: interruption });
      }
    } finally {
      if (work.current === controller) work.current = null;
    }
  }

  async function check() {
    if (screen.kind !== "processing" || work.current) return;
    const controller = new AbortController();
    work.current = controller;
    setScreen({ kind: "reconnecting", file: screen.file, stage: screen.stage });
    try {
      const data = await reconnect(url);
      if (controller.signal.aborted) return;
      if ("review" in data) setScreen({ kind: "review", review: data.review });
      else if ("result" in data) complete(data.result);
      else setScreen({ ...screen, stage: data.stage, interruption: "The import is still running. Reconnect in a moment to check again." });
    } catch (cause) {
      if (controller.signal.aborted) return;
      if (cause instanceof ImportFailure && cause.status && cause.status !== 503) reportFailure(cause);
      else setScreen({ ...screen, interruption: failure(cause) });
    } finally {
      if (work.current === controller) work.current = null;
    }
  }

  const back = <Link href={destination} className={buttonClassNames()}>Back to Topic</Link>;
  function content() {
    switch (screen.kind) {
      case "upload":
        if (paste) return <PasteEditor draft={pasteDraft} change={next => { setPasteDraft(next); setPasteError(""); setPasteSignIn(false); }}
          error={pasteError} signIn={pasteSignIn} review={checkPaste}
          cancel={() => pasteDraft.text.trim() ? setLeave(destination) : router.replace(destination)} />;
        return available ? <Upload fileMB={fileMB} onGenerate={start} onSelection={setFileSelected}
          cancel={() => fileSelected ? setLeave(destination) : router.replace(destination)} /> :
          <ScrollReveal className={utility} preset="card" rootMargin="0px" revealOnFocus>
            <h2 className={heading}>Smart Import is unavailable</h2>
            <p className="text-muted">You can still create flashcards manually or use Paste &amp; Import.</p>
            {back}
          </ScrollReveal>;
      case "processing":
        return <Processing file={screen.file} stage={screen.stage} interruption={screen.interruption} retry={check} cancel={() => setLeave("")} />;
      case "reconnecting":
        return screen.stage === "validating" ? <ReviewSkeleton /> : <ProcessingSkeleton />;
      case "checking-paste":
        return <ReviewSkeleton />;
      case "returning":
        return <p role="status" className="text-sm text-muted">Returning to your topic…</p>;
      case "error":
        return <ScrollReveal className={utility} preset="card" rootMargin="0px" revealOnFocus>
          <h2 className={heading}>Import interrupted</h2>
          <p role="alert" className={errorClass}>{screen.message}</p>
          <div className={actions}>
            {screen.status === 401 ? <Link className={buttonClassNames()} href="/login">Sign in</Link> :
              [403, 404].includes(screen.status) ? <Link href="/subjects" className={buttonClassNames()}>Back to library</Link> :
              <>{back}<Button variant="outline" onClick={reset}>Return to upload</Button></>}
          </div>
        </ScrollReveal>;
      case "review":
        return <ReviewList review={screen.review} topicId={topicId} url={url} saving={setSaving}
          leave={() => setLeave("")} complete={complete} />;
    }
  }

  const reviewing = screen.kind === "review" || screen.kind === "returning";
  const active = reviewing ? (paste ? 1 : 2) + Number(saving !== "idle" || screen.kind === "returning")
    : processing || screen.kind === "checking-paste" ? 1 : 0;
  return <WorkspaceFrame eyebrow={paste ? "PASTE & IMPORT" : "SMART IMPORT"}
    lead={reviewing ? "Review your flashcards." : paste ? "Bring your notes to life." : "Learn from your documents."} accent=""
    description={reviewing ? "Make sure everything looks right before saving." : paste ? "Turn prepared study materials into flashcards." : "Turn study materials into flashcards."}
    navigation={navigation} skeleton={skeleton}>
    <div className={importGrid}>
      <WorkflowSteps active={active} paste={paste} />
      <div ref={region} tabIndex={-1} role="region" aria-label={paste ? "Paste & Import" : "Smart Import"} className="min-w-0 scroll-mt-4 outline-none">{content()}</div>
    </div>
    {leave !== null && <Modal open presentation="editorial" action="confirmation" alert busy={discarding}
      title={processing ? "Cancel import?" : "Discard changes?"}
      onClose={() => { setLeave(null); setDiscardError(""); }} footer={<>
        <button type="button" disabled={discarding} className={modalCancelClass} onClick={() => { setLeave(null); setDiscardError(""); }}>
          {processing ? "Keep importing" : "Stay here"}
        </button>
        <button type="button" disabled={discarding} className={modalDangerClass} onClick={discard}>
          <ModalButtonContent loading={discarding} label={processing ? "Cancel import" : "Discard changes"} loadingLabel="Leaving…" />
        </button>
      </>}>
      <p className="text-sm leading-6 text-muted">{processing ?
        "Generation may already be in progress. Cancelling discards this draft. Usage already consumed still counts." :
        paste && !leave ? "The pasted text and format will stay in this tab. Reviewing again replaces the cards and selection." :
          "Your unsaved work will be lost."}</p>
      {discardError && <p role="alert" className={errorClass}>{discardError}</p>}
    </Modal>}
  </WorkspaceFrame>;
}
