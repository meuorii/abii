"use client";

import { useId } from "react";
import { CircleCheck, ListX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal, modalCancelClass, modalPrimaryClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";
import { settingsLayout as layout } from "./settings-layout";

const information = [
  ["Export Data", "Downloads account details and settings, folders, subjects, topics, flashcards, review history, completed study sessions, supporting completion evidence, and notifications as JSON. Password hashes and session tokens are not included."],
  ["Clear History", "Removes review records, completed quiz sessions, achievement activity, and supporting badge evidence. Study materials and verified permanent badge awards remain."],
  ["Delete Materials", "Removes subjects, subject folders, topics, topic folders, flashcards, quiz sessions, review records, and supporting achievement activity. Your account, preferences, and verified permanent badge awards remain."],
  ["Delete Account", "Available from Profile. After you type DELETE and confirm, your account, settings, materials, records, badge awards, notifications, and sessions are removed."],
] as const;

const modalCopy = "mt-1.5 text-sm leading-relaxed wrap-anywhere text-muted md:mt-2 xl:text-[15px]";

export function PrivacyInformation({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <Modal presentation="editorial" headerLayout="settings-detail" open={open} onClose={onClose} action="information" size="lg"
    title="Your data, your choice" description="What these controls do"
    footer={<Button type="button" onClick={onClose} className="col-span-full min-h-12!">Close</Button>}>
    <div className="@container/settings-modal">
      <div className={layout.modalGrid}>{information.map(([title, copy]) => (
        <section key={title}><h3 className={layout.groupHeading}>{title}</h3><p className={modalCopy}>{copy}</p></section>
      ))}</div>
      <p className="mt-6 text-sm leading-snug text-muted">This summary describes the data controls currently implemented in Abii. It does not make additional privacy guarantees.</p>
    </div>
  </Modal>;
}

export function ConfirmStudyRemoval({ operation, open, busy, error, onClose, onConfirm }: {
  operation: "history" | "materials"; open: boolean; busy: boolean; error?: string; onClose: () => void; onConfirm: () => void;
}) {
  const errorId = useId();
  const history = operation === "history";
  const removed = history ?
    ["Review records and completed quiz sessions", "Supporting achievement activity and badge evidence"] :
    ["Subjects, subject folders, topics, topic folders, and flashcards", "Quiz sessions and review records", "Supporting achievement activity and badge evidence"];
  const retained = history ?
    ["Account and preferences", "Subjects, folders, topics, and flashcards", "Verified permanent badge awards"] :
    ["Account and preferences", "Verified permanent badge awards"];

  return <Modal presentation="editorial" headerLayout="settings-detail" open={open} onClose={onClose} action="delete" size="lg" alert busy={busy}
    title={history ? "Clear Study History?" : "Delete Study Materials?"}
    description={history ? "Remove review history and completed quiz records." : "Remove your saved study materials and related records."}
    footer={<>
      <button type="button" disabled={busy} onClick={onClose} className={modalCancelClass + " min-h-12! wrap-anywhere"}>Cancel</button>
      <button type="button" disabled={busy} onClick={onConfirm} aria-describedby={error ? errorId : undefined} className={modalPrimaryClass + " min-h-12! wrap-anywhere"}>
        <ModalButtonContent loading={busy} label={history ? "Clear History" : "Delete Materials"} loadingLabel={history ? "Clearing History…" : "Deleting Materials…"} />
      </button>
    </>}>
    <div className="@container/settings-modal">
      <div className={layout.modalGrid}>
        <section><h3 className={layout.groupHeading + " flex items-center gap-2"}><ListX aria-hidden="true" className="size-4 shrink-0 text-muted" />What will be removed</h3>
          <ul className={modalCopy + " list-disc space-y-1 pl-5"}>{removed.map((item) => <li key={item}>{item}</li>)}</ul>
        </section>
        <section><h3 className={layout.groupHeading + " flex items-center gap-2"}><CircleCheck aria-hidden="true" className="size-4 shrink-0 text-success-text" />What will remain</h3>
          <ul className={modalCopy + " list-disc space-y-1 pl-5"}>{retained.map((item) => <li key={item}>{item}</li>)}</ul>
        </section>
      </div>
      <p className="mt-6 rounded-2xl bg-error-bg p-4 text-sm font-semibold text-error-text xl:p-5">This action cannot be undone.</p>
      {error && <p id={errorId} className="mt-4 text-sm text-error-text">{error}</p>}
    </div>
  </Modal>;
}
