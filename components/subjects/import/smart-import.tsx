"use client";

import { useEffect, useRef, useState } from "react";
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
import { abandon, failure, generate, ImportFailure, reconnect, type Stage } from "./client";
import { actions, errorClass, heading, utility } from "./layout";
import { ReviewList } from "./review";
import { ReviewSkeleton } from "./skeletons";
import { Processing, Upload } from "./upload";

type Screen =
  | { kind: "upload" }
  | { kind: "processing"; file: File; stage: Stage; interruption: string }
  | { kind: "reconnecting"; file: File; stage: Stage }
  | { kind: "error"; message: string; status: number }
  | { kind: "review"; review: Review }
  | { kind: "complete"; result: SaveResult; excluded: number };

type SaveState = "idle" | "pending" | "retry";

export function SmartImport({ topicId, topicName, destination, available, fileMB }: {
  topicId: string; topicName: string; destination: string; available: boolean; fileMB: number;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [screen, setScreen] = useState<Screen>({ kind: "upload" });
  const [url, setUrl] = useState("");
  const [leave, setLeave] = useState<string | null>(null);
  const [discarding, setDiscarding] = useState(false);
  const [discardError, setDiscardError] = useState("");
  const [saving, setSaving] = useState<SaveState>("idle");
  const work = useRef<AbortController | null>(null);
  const region = useRef<HTMLDivElement>(null);
  const processing = screen.kind === "processing" || screen.kind === "reconnecting";
  const dirty = processing || (screen.kind === "review" && screen.review.cards.length > 0);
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
      if (saving !== "pending" && !document.querySelector("[aria-modal=true]")) setLeave(href);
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
    setUrl("");
    setScreen({ kind: "upload" });
    router.refresh();
  }

  async function discard() {
    if (leave === null || discarding) return;
    setDiscarding(true);
    setDiscardError("");
    work.current?.abort();
    work.current = null;
    try {
      if (saving !== "retry") await abandon(url);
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
    setSaving("idle");
    if (result.failed) {
      reportFailure(new ImportFailure(`${result.saved} saved, ${result.skipped} skipped and ${result.failed} not yet saved. Retry in the original review tab.`, 409));
      return;
    }
    const excluded = screen.kind === "review" ? screen.review.skipped + screen.review.duplicates : 0;
    setScreen({ kind: "complete", result, excluded });
    if (result.saved) {
      notifyAchievementActivity();
      notifyStateChanged();
    }
    toast({
      kind: result.saved ? "success" : "info",
      title: result.saved ? "Flashcards imported" : "No new flashcards",
      message: `${result.saved} saved to ${topicName}. ${result.skipped + excluded} skipped.`,
    });
    router.refresh();
  }

  function reportFailure(cause: unknown) {
    const message = failure(cause);
    setScreen({ kind: "error", message, status: cause instanceof ImportFailure ? cause.status : 0 });
    toast({ kind: "error", title: "Import interrupted", message });
  }

  async function start(file: File) {
    if (work.current) return;
    const controller = new AbortController();
    work.current = controller;
    const job = `/api${destination}/import?job=${crypto.randomUUID()}`;
    setUrl(job);
    const active = (stage: Stage) => {
      if (!controller.signal.aborted) setScreen({ kind: "processing", file, stage, interruption: "" });
    };
    active("uploading");
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(115_000)]);
      const review = await generate(job, file, signal, active);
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
  const retry = <Button variant="outline" onClick={reset}>Import Another</Button>;

  function content() {
    switch (screen.kind) {
      case "upload":
        return available ? <Upload fileMB={fileMB} topicName={topicName} onGenerate={start} /> :
          <ScrollReveal className={utility} preset="card" rootMargin="0px" revealOnFocus>
            <h2 className={heading}>Smart Import is unavailable</h2>
            <p className="text-muted">You can still create flashcards manually in your topic.</p>
            {back}
          </ScrollReveal>;
      case "processing":
        return <Processing file={screen.file} stage={screen.stage} interruption={screen.interruption} retry={check} cancel={() => setLeave("")} />;
      case "reconnecting":
        return <ReviewSkeleton />;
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
      case "review": {
        const { review } = screen;
        if (review.cards.length) return <ReviewList review={review} topicId={topicId} url={url} saving={setSaving}
          leave={() => setLeave("")} complete={complete} />;
        return <ScrollReveal className={utility} preset="card" rootMargin="0px" revealOnFocus>
          <h2 className={heading}>{review.duplicates ? "Already in your library" : "No useful flashcards found"}</h2>
          <p>{review.filename}</p>
          <p className="text-muted">{review.duplicates ? `All ${review.duplicates} usable cards matched existing flashcards.` :
            "Try a document with definitions, concepts or detailed explanations."} No flashcards were saved.</p>
          {review.skipped > 0 && <p>{review.skipped} skipped.</p>}
          {review.warnings.map((message, index) => <p key={index} className="text-sm text-warning-text">{message}</p>)}
          <div className={actions}>{back}{retry}</div>
        </ScrollReveal>;
      }
      case "complete": {
        const { saved, skipped } = screen.result;
        return <ScrollReveal className={`${utility} text-center`} preset="card" rootMargin="0px" revealOnFocus>
          <h2 className={heading}>{saved ? "Ready for your next review." : "Already in your library"}</h2>
          <p role="status"><strong className="mb-1 block text-5xl font-bold">{saved}</strong>
            {saved === 1 ? "Flashcard" : "Flashcards"} imported into {topicName}</p>
          {skipped + screen.excluded > 0 && <p className="text-muted">{skipped + screen.excluded} skipped during generation or duplicate checks.</p>}
          <div className={`${actions} justify-center`}>{back}{retry}</div>
        </ScrollReveal>;
      }
    }
  }

  return <>
    <div ref={region} tabIndex={-1} role="region" aria-label="Smart Import" className="min-w-0 scroll-mt-4 outline-none">{content()}</div>
    {leave !== null && <Modal open presentation="editorial" action="confirmation" alert busy={discarding}
      title={processing ? "Cancel import?" : "Leave this draft?"}
      onClose={() => { setLeave(null); setDiscardError(""); }} footer={<>
        <button type="button" disabled={discarding} className={modalCancelClass} onClick={() => { setLeave(null); setDiscardError(""); }}>
          {processing ? "Keep importing" : "Stay here"}
        </button>
        <button type="button" disabled={discarding} className={modalDangerClass} onClick={discard}>
          <ModalButtonContent loading={discarding} label={processing ? "Cancel import" : saving === "retry" ? "Leave draft" : "Discard draft"} loadingLabel="Leaving…" />
        </button>
      </>}>
      <p className="text-sm leading-6 text-muted">{processing ?
        "Generation may already be in progress. Cancelling discards this draft. Usage already consumed still counts." :
        saving === "retry" ? "Some flashcards may already be saved. Leaving loses your changes and the option to retry this selection." :
          "Your draft and unsaved edits will be lost. Nothing will be added to your topic."}</p>
      {discardError && <p role="alert" className={errorClass}>{discardError}</p>}
    </Modal>}
  </>;
}
