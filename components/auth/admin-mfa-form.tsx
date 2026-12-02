"use client";
import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/toast-provider";
import { safeAdminPath } from "@/lib/auth/redirect";

export function AdminMfaForm({ next }: { next: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const field = useRef<HTMLInputElement>(null);
  const submitting = useRef(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setMessage("");
    let verified = false;
    try {
      const response = await fetch("/api/auth/admin-mfa", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: field.current?.value.trim(), next }) });
      const result = await response.json();
      if (response.ok) {
        verified = true;
        toast({ kind: "success", title: "Verification successful!", message: "Your administrator session is ready." });
        await new Promise<void>(resolve => {
          const waitForToastRender = () => {
            const card = [...document.querySelectorAll<HTMLElement>(".abii-toast")].find(item => item.querySelector("h2")?.textContent === "Verification successful!");
            const bounds = card?.getBoundingClientRect();
            if (card && bounds?.width && bounds.height && Number(getComputedStyle(card).opacity) > 0) requestAnimationFrame(() => resolve());
            else requestAnimationFrame(waitForToastRender);
          };
          requestAnimationFrame(waitForToastRender);
        });
        router.replace(safeAdminPath(result.redirectTo)); return;
      }
      setMessage(result.message || "Verification failed. Please try again.");
      toast({ kind: "error", title: "Verification failed", message: "Check your code and try again." });
    } catch { setMessage("Could not connect. Please try again."); toast({ kind: "error", title: "Verification failed", message: "Could not connect. Please try again." }); }
    finally { submitting.current = false; setBusy(false); if (!verified) { field.current?.select(); field.current?.focus(); } }
  }
  return <form onSubmit={submit} className="space-y-4" aria-busy={busy}>
    <label className="block text-sm font-semibold" htmlFor="admin-code">Authenticator code</label>
    <input ref={field} id="admin-code" name="code" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" aria-describedby={message ? "verification-error" : undefined} className="block min-h-12 w-full rounded-xl border border-border px-4 py-3 tracking-widest focus-visible:ring-2 focus-visible:ring-pink-primary" />
    {message && <p id="verification-error" role="alert" className="text-sm text-error">{message}</p>}
    <button disabled={busy} className="min-h-12 w-full rounded-xl bg-[#C65380] font-semibold text-white disabled:opacity-60">{busy ? "Verifying…" : "Verify code"}</button>
    <Link href="/login" className="block text-center text-sm text-[#B74672] underline">Return to sign in</Link>
  </form>;
}
