import type { ToastKind } from "@/components/ui/toast-config";

const noticeKey = "abii.admin.redirect-notice";
const lifetimeMs = 30_000;

export type AdminRedirectNotice = { kind: ToastKind; title: string; message: string; destination?: "admin" | "login" };

export function storeAdminRedirectNotice(notice: AdminRedirectNotice) {
  try { sessionStorage.setItem(noticeKey, JSON.stringify({ ...notice, destination: notice.destination ?? "admin", expiresAt: Date.now() + lifetimeMs })); }
  catch { /* Storage is only a display hint; the server action remains authoritative. */ }
}

export function consumeAdminRedirectNotice(destination: "admin" | "login" = "admin"): AdminRedirectNotice | null {
  try {
    const raw = sessionStorage.getItem(noticeKey);
    sessionStorage.removeItem(noticeKey);
    if (!raw) return null;
    const notice = JSON.parse(raw) as Partial<AdminRedirectNotice> & { expiresAt?: number };
    if (typeof notice.expiresAt !== "number" || notice.expiresAt <= Date.now() || notice.destination !== destination || notice.kind !== "success" || typeof notice.title !== "string" || typeof notice.message !== "string") return null;
    return { kind: notice.kind, title: notice.title, message: notice.message };
  } catch {
    try { sessionStorage.removeItem(noticeKey); } catch { /* Ignore unavailable browser storage. */ }
    return null;
  }
}
