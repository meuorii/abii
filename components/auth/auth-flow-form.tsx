"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/toast-provider";
import { OtpInput } from "./otp-input";
import { authScene } from "./scene/scene-signal";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";

type Mode = "verify" | "forgot" | "reset";
const field = "mt-2 block min-h-12 w-full rounded-xl border border-border bg-surface px-4 py-3 text-base text-foreground outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-secondary-surface disabled:cursor-not-allowed disabled:opacity-70 sm:text-sm";

export function AuthFlowForm({ mode, nextPath = "/dashboard" }: { mode: Mode; nextPath?: string }) {
  const router = useRouter(), { toast } = useToast();
  const emailInput = useRef<HTMLInputElement>(null);
  const inFlight = useRef(false);
  const [email, setEmail] = useState(""), [code, setCode] = useState(""), [password, setPassword] = useState(""), [confirm, setConfirm] = useState("");
  const [step, setStep] = useState<"email" | "code" | "done">(mode === "verify" ? "code" : mode === "reset" ? "done" : "email");
  const [stepChanged, setStepChanged] = useState(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [seconds, setSeconds] = useState(0), [show, setShow] = useState(false);

  useEffect(() => {
    if (mode !== "verify") return;
    fetch("/api/auth/verify-email/pending").then(r => r.json()).then(v => {
      if (v.verified) router.replace("/dashboard");
      else if (v.email) { setEmail(v.email); setSeconds(v.retryAfter || 0); }
      else setError("Your verification session expired. Please sign in again.");
    }).catch(() => setError("We couldn't load your verification session."));
  }, [mode, router]);

  useEffect(() => {
    if (mode === "forgot" && new URLSearchParams(window.location.search).get("expired") === "1") {
      setError("Your reset session expired or is invalid. Please request a new recovery code.");
    }
  }, [mode]);

  useEffect(() => {
    if (mode !== "reset") return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("verified") !== "1") return;
    url.searchParams.delete("verified");
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    toast({ kind: "success", title: "Recovery code verified!", message: "You can now create a new password." });
  }, [mode, toast]);

  useEffect(() => {
    if (mode === "forgot" && stepChanged && step === "email") emailInput.current?.focus();
  }, [mode, step, stepChanged]);

  useEffect(() => {
    if (mode !== "verify" && step !== "code") return;
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds(s => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds, mode, step]);

  const [typingPassword, setTypingPassword] = useState(false);
  useEffect(() => {
    authScene.hide(typingPassword && !show);
    return () => authScene.hide(false);
  }, [typingPassword, show]);
  useEffect(() => {
    if (error) authScene.react("sad");
  }, [error]);

  async function call(url: string, payload: unknown) {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || "We couldn't complete that request.");
    return data;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true; setBusy(true); setError("");
    try {
      if (mode === "verify") {
        if (code.length !== 6) throw new Error("Enter all six digits.");
        const result = await call("/api/auth/verify-email", { code, next: nextPath });
        authScene.react("happy");
        toast({ kind: "success", title: "Email verified", message: "You can now continue learning." });
        router.replace(result.redirectTo || "/dashboard");
      } else if (mode === "forgot" && step === "email") {
        setCode("");
        await call("/api/auth/forgot-password", { email });
        authScene.react("nod");
        toast({ kind: "info", title: "Check your email", message: "If an account exists for this address, we'll send a recovery code." });
        setStep("code"); setStepChanged(true); setSeconds(60);
      } else if (mode === "forgot" && step === "code") {
        if (code.length !== 6) throw new Error("Enter all six digits.");
        await call("/api/auth/forgot-password/verify", { email, code });
        authScene.react("happy");
        router.push("/reset-password?verified=1");
      } else {
        await call("/api/auth/forgot-password/reset", { password, confirmPassword: confirm });
        authScene.react("happy");
        toast({ kind: "success", title: "Password updated!", message: "Your password has been changed. Please sign in again." });
        router.replace("/login");
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Please try again."); }
    finally { inFlight.current = false; setBusy(false); }
  }

  async function resend() {
    if (inFlight.current) return;
    inFlight.current = true; setBusy(true); setError("");
    try {
      await call(mode === "verify" ? "/api/auth/verify-email/resend" : "/api/auth/forgot-password/resend", mode === "verify" ? {} : { email });
      setSeconds(60); setCode("");
      if (mode === "verify") toast({ kind: "success", title: "Code sent", message: "Check your inbox." });
      else toast({ kind: "info", title: "Check your email", message: "If the address is registered, a recovery code will be sent when eligible." });
    } catch (e) { setError(e instanceof Error ? e.message : "Please try again."); }
    finally { inFlight.current = false; setBusy(false); }
  }

  function changeEmail() { setCode(""); setError(""); setSeconds(0); setStep("email"); setStepChanged(true); }

  const stepKey = mode === "forgot" ? step : mode;
  const recoveryTransition = mode === "forgot" && stepChanged;
  const formStageClass = recoveryTransition ? "auth-flow-step-enter" : "";

  const heading = mode === "verify"
    ? { eyebrow: "Email verification", title: "Verify your email", description: "Enter the six-digit code sent to:" }
    : mode === "reset"
      ? { eyebrow: "Account recovery", title: "Create a new password", description: "Choose a new password for your account." }
      : step === "code"
        ? { eyebrow: "Account recovery", title: "Enter your recovery code", description: "We sent a code to:" }
        : { eyebrow: "Account recovery", title: "Forgot your password?", description: "Enter your email to receive a recovery code." };

  return <div className="w-full max-w-[440px]">
    <header className="mb-7">
      <p className="abii-enter abii-enter-1 text-sm font-semibold text-muted">{heading.eyebrow}</p>
      <h1 className="abii-enter abii-enter-2 mt-2 text-[28px] font-bold leading-[1.12] tracking-[-0.035em] text-foreground sm:text-4xl">{heading.title}</h1>
      <p className="abii-enter abii-enter-3 mt-2 text-[15px] leading-6 text-muted">
        {heading.description}{(mode === "verify" || (mode === "forgot" && step === "code")) && <span className="mt-1 block font-semibold text-foreground">{email || "your email address"}</span>}
      </p>
    </header>
    <form onSubmit={submit} className={`auth-flow-form ${mode === "forgot" ? "min-h-[260px]" : ""}`} noValidate aria-busy={busy}>
    <div key={stepKey} className={`space-y-5 ${formStageClass}`}>
      {mode === "verify" || (mode === "forgot" && step === "code") ? <>
        <OtpInput value={code} onChange={setCode} disabled={busy} label={mode === "verify" ? "Verification code" : "Recovery code"} hasError={!!error} autoFocus={recoveryTransition} className={recoveryTransition ? "" : "auth-otp-enter"} />
        <p className={`text-center text-sm text-muted ${recoveryTransition ? "" : "abii-enter auth-enter-5"}`}>Code expires in 10 minutes.</p>
        {mode === "forgot" && <button type="button" disabled={busy} onClick={changeEmail} className={`mx-auto block text-sm text-primary underline transition-colors duration-150 hover:text-primary-hover focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover disabled:opacity-60 ${recoveryTransition ? "" : "abii-enter auth-enter-6"}`}>Change email</button>}
      </> : mode === "forgot" ? <div className={`${recoveryTransition ? "" : "abii-enter abii-enter-4"}`}>
        <label htmlFor="email" className="block text-sm font-semibold text-foreground">Email address</label>
        <input ref={emailInput} id="email" className={field} type="email" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} disabled={busy} required />
      </div> : <>
        <div className="abii-enter abii-enter-4">
          <label htmlFor="password" className="block text-sm font-semibold text-foreground">New password</label>
          <div className="relative">
            <input id="password" type={show ? "text" : "password"} autoComplete="new-password" className={`${field} pr-12`} value={password} onChange={e => setPassword(e.target.value)} onFocus={() => setTypingPassword(true)} onBlur={() => setTypingPassword(false)} minLength={8} maxLength={128} required disabled={busy} />
            <button type="button" onClick={() => setShow(x => !x)} disabled={busy} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-muted transition-colors duration-150 hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-hover disabled:cursor-not-allowed disabled:opacity-60">
              <span key={show ? "visible" : "hidden"} className="auth-icon-swap">{show ? <EyeOff aria-hidden="true" className="h-5 w-5" /> : <Eye aria-hidden="true" className="h-5 w-5" />}</span>
            </button>
          </div>
        </div>
        <div className="abii-enter auth-enter-5">
          <label htmlFor="confirm" className="block text-sm font-semibold text-foreground">Confirm new password</label>
          <div className="relative">
            <input id="confirm" type={show ? "text" : "password"} autoComplete="new-password" className={`${field} pr-12`} value={confirm} onChange={e => setConfirm(e.target.value)} onFocus={() => setTypingPassword(true)} onBlur={() => setTypingPassword(false)} minLength={8} maxLength={128} required disabled={busy} />
            <button type="button" onClick={() => setShow(x => !x)} disabled={busy} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-muted transition-colors duration-150 hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-hover disabled:cursor-not-allowed disabled:opacity-60">
              <span key={show ? "visible" : "hidden"} className="auth-icon-swap">{show ? <EyeOff aria-hidden="true" className="h-5 w-5" /> : <Eye aria-hidden="true" className="h-5 w-5" />}</span>
            </button>
          </div>
        </div>
      </>}

      {error && <p role="alert" aria-live="assertive" className="auth-error-enter rounded-lg border border-error bg-error-bg px-3.5 py-3 text-sm text-error-text">{error}</p>}
      <Button type="submit" size="lg" disabled={busy || ((mode === "verify" || step === "code") && code.length !== 6)} className={`!mt-6 w-full ${recoveryTransition ? "" : mode === "forgot" ? "abii-enter auth-enter-5" : mode === "reset" ? "abii-enter auth-enter-6" : "abii-enter auth-enter-5"}`}>
        {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
        <span>{busy ? "Please wait…" : mode === "verify" ? "Verify Email" : mode === "forgot" ? step === "email" ? "Send Code" : "Verify Code" : "Reset Password"}</span>
      </Button>
      {(mode === "verify" || (mode === "forgot" && step === "code")) && <div className={`text-center ${recoveryTransition ? "" : "abii-enter auth-enter-6"}`}>
        <button type="button" disabled={busy || seconds > 0} onClick={resend} className="text-sm font-semibold text-primary transition-colors duration-150 hover:text-primary-hover focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover disabled:text-muted">
          {seconds > 0 ? `Resend code in ${seconds}s` : "Resend Code"}
        </button>
      </div>}
      <p className={`!mt-6 border-t border-border/70 pt-4 text-center text-sm text-muted ${recoveryTransition ? "" : mode === "forgot" ? "abii-enter auth-enter-6" : mode === "reset" ? "abii-enter auth-enter-7" : "abii-enter auth-enter-6"}`}>
        <Link href="/login" className="font-semibold text-primary underline-offset-4 transition-colors duration-150 hover:text-primary-hover hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">Back to Login</Link>
      </p>
    </div>
    </form>
  </div>;
}
