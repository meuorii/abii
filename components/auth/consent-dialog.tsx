import { Modal, modalCancelClass, modalPrimaryClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";
import type { AuthFieldErrors } from "@/lib/auth/validation";
import { ConsentFields, type Consent } from "./consent-fields";

export function ConsentDialog({ open, busy, value, onChange, errors, onCancel, onConfirm }: {
  open: boolean; busy: boolean; value: Consent; onChange: (value: Consent) => void; errors: AuthFieldErrors; onCancel: () => void; onConfirm: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} action="create" learner presentation="editorial" headerLayout="settings-detail" busy={busy} title="One last step" description="Abii is for ages 13 and up."
      footer={<>
        <button type="button" disabled={busy} onClick={onCancel} className={modalCancelClass + " min-h-12! rounded-xl"}>Cancel</button>
        <button type="button" disabled={busy} onClick={onConfirm} className={modalPrimaryClass + " min-h-12! rounded-xl"}>
          <ModalButtonContent loading={busy} label="Agree and create" loadingLabel="Creating…" />
        </button>
      </>}>
      <ConsentFields value={value} onChange={onChange} errors={errors} disabled={busy} />
    </Modal>
  );
}
