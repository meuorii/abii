"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/toast-provider";
import { Button } from "@/components/ui/button";
import { OtpInput } from "./otp-input";
import { authScene } from "./scene/scene-signal";
import { safeAdminPath } from "@/lib/auth/redirect";

export function AdminMfaForm({ next }: { next: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const submitting = useRef(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  useEffect(() => {
    if (message) authScene.react("sad");
  }, [message]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/auth/admin-mfa", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, next }) });
      const result = await response.json();
      if (response.ok) {
        authScene.react("happy");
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
    finally { submitting.current = false; setBusy(false); }
  }
  return <form onSubmit={submit} className="space-y-5" aria-busy={busy}>
    <OtpInput value={code} onChange={setCode} disabled={busy} label="Authenticator code" hasError={!!message} autoFocus={!!message} describedBy={message ? "verification-error" : undefined} />
    {message && <p id="verification-error" role="alert" className="text-sm text-error-text">{message}</p>}
    <Button type="submit" disabled={busy || code.length !== 6} size="lg" className="!mt-6 w-full">{busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}{busy ? "Verifying…" : "Verify code"}</Button>
    <Link href="/login" className="!mt-6 block border-t border-border/70 pt-4 text-center text-sm text-primary underline">Return to sign in</Link>
  </form>;
}
