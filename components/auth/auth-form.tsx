"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/toast-provider";
import { safeAdminPath, safeNextPath } from "@/lib/auth/redirect";
import { consumeAdminRedirectNotice } from "@/components/admin/admin-redirect-notice";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authScene } from "./scene/scene-signal";
import { emptyConsent } from "./consent-fields";
import { ConsentDialog } from "./consent-dialog";
import { validateConsent, type AuthFieldErrors } from "@/lib/auth/validation";

type Mode = "login" | "register";
type FieldErrors = AuthFieldErrors;

function EyeIcon({ visible }: { visible: boolean }) {
  const Icon = visible ? EyeOff : Eye;
  return <Icon aria-hidden="true" className="h-5 w-5" />;
}

export function AuthForm({ mode, initialMessage = "" }: { mode: Mode; initialMessage?: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(emptyConsent);
  const [asking, setAsking] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState(initialMessage);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const [typingPassword, setTypingPassword] = useState(false);
  useEffect(() => {
    authScene.hide(typingPassword && !showPassword);
    return () => authScene.hide(false);
  }, [typingPassword, showPassword]);
  // Abii is sorry about anything that stopped the form.
  useEffect(() => {
    if (Object.keys(errors).length || (message && message !== initialMessage)) authScene.react("sad");
  }, [errors, message, initialMessage]);
  const isRegister = mode === "register";
  useEffect(() => {
    if (mode !== "login") return;
    const notice = consumeAdminRedirectNotice("login");
    if (notice) toast(notice);
  }, [mode, toast]);
  const fieldClass = "mt-2 block min-h-12 w-full rounded-xl border border-border bg-surface px-4 py-3 text-base text-foreground outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-muted hover:border-primary focus:border-primary focus:ring-4 focus:ring-secondary-surface disabled:cursor-not-allowed disabled:opacity-70 sm:text-sm";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true); setMessage(""); setErrors({});
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setErrors({ email: email.trim() ? "Enter a valid email address, such as name@example.com." : "Enter your email address to continue." }); setBusy(false); submitting.current = false; return;
    }
    if (isRegister && name.trim().length < 2) {
      setErrors({ name: "Enter your name using at least 2 characters." }); setBusy(false); submitting.current = false; return;
    }
    if (password.length < (isRegister ? 8 : 1)) {
      setErrors({ password: isRegister ? "Your password must contain at least 8 characters." : "Enter your password to sign in." }); setBusy(false); submitting.current = false; return;
    }
    // Sign-up asks for age and agreement in a dialog before anything is sent.
    if (isRegister) { setAsking(true); setBusy(false); submitting.current = false; return; }
    await send();
  }

  async function agreeAndCreate() {
    if (submitting.current) return;
    const consentErrors = validateConsent(consent).errors;
    setErrors(consentErrors); setMessage("");
    if (Object.keys(consentErrors).length) return;
    submitting.current = true;
    setBusy(true);
    await send();
  }

  async function send() {
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isRegister ? { name: name.trim(), email: email.trim(), password, ...consent } : { email: email.trim(), password }),
      });
      const result = await response.json().catch(() => ({}));
      // The response code is authoritative: HTTP 202 is a successful pending
      // verification step, never a fully authenticated login.
      if (result.code === "VERIFICATION_FLOW_UNAVAILABLE") {
        setMessage(result.message || "We couldn't start email verification. Please try again shortly.");
        if (!isRegister) toast({ kind: "error", title: "Unable to sign in", message: "Please try again shortly." });
        return;
      }
      if (response.ok && result.code === "ADMIN_MFA_REQUIRED") {
        authScene.react("happy");
        const next = safeAdminPath(new URLSearchParams(window.location.search).get("next"));
        toast({ kind: "info", title: "Password verified", message: "Enter your authenticator code to complete sign-in." });
        router.replace(`/login/mfa?next=${encodeURIComponent(next)}`);
        return;
      }
      if (result.code === "EMAIL_VERIFICATION_REQUIRED") {
        authScene.react("happy");
        const next = safeNextPath(new URLSearchParams(window.location.search).get("next"));
        const deliveryUnavailable = result.deliveryStatus === "unavailable" || (isRegister && !response.ok);
        toast({
          kind: deliveryUnavailable ? "info" : "success",
          title: "Verify your email",
          message: deliveryUnavailable
            ? "Email verification is required. You can request a code on the verification page."
            : "Check your inbox for your verification code.",
        });
        router.replace(`/verify-email?next=${encodeURIComponent(next)}`);
        return;
      }
      if (!response.ok) {
        // Anything that is not about consent is fixed on the form behind the dialog.
        if (!["ageGroup", "acceptTerms", "guardianConfirmed"].some((key) => result.errors?.[key])) setAsking(false);
        setMessage(isRegister ? (result.message || "Couldn't create your account. Check your details and try again.") : "Couldn't sign in. Check your details and try again.");
        setErrors(result.errors || {});
        if (!isRegister) toast({ kind: "error", title: "Unable to sign in", message: "Check your details and try again." });
        return;
      }
      if (isRegister) { authScene.react("happy"); const next = safeNextPath(new URLSearchParams(window.location.search).get("next")); router.replace(`/verify-email?next=${encodeURIComponent(next)}`); return; }
      if (result.code !== "AUTHENTICATED") {
        setMessage("Couldn't sign in. Check your details and try again.");
        toast({ kind: "error", title: "Unable to sign in", message: "Check your details and try again." });
        return;
      }
      authScene.react("happy");
      toast({ kind: "success", title: "Welcome back!", message: "You're signed in and ready to continue." });
      const next = new URLSearchParams(window.location.search).get("next");
      router.replace(safeNextPath(next || result.redirectTo));
    } catch {
      setAsking(false);
      setMessage("We couldn't connect just now. Please try again in a moment.");
      if (!isRegister) toast({ kind: "error", title: "Unable to sign in", message: "We couldn't connect. Please try again." });
    } finally { submitting.current = false; setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate aria-busy={busy}>
      {isRegister && <div className="abii-enter abii-enter-1">
        <label htmlFor="name" className="text-sm font-semibold text-foreground">Your name</label>
        <input id="name" name="name" autoComplete="name" placeholder="What should we call you?" value={name} onChange={e => setName(e.target.value)} className={fieldClass} maxLength={80} required disabled={busy} aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-error" : undefined} />
        {errors.name && <p id="name-error" className="mt-1.5 text-sm text-error-text">{errors.name}</p>}
      </div>}
      <div className="abii-enter abii-enter-2">
        <label htmlFor="email" className="text-sm font-semibold text-foreground">Email address</label>
        <input id="email" name="email" type="email" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} className={fieldClass} maxLength={254} required disabled={busy} aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} />
        {errors.email && <p id="email-error" className="mt-1.5 text-sm text-error-text">{errors.email}</p>}
      </div>
      <div className="abii-enter abii-enter-3">
        <label htmlFor="password" className="text-sm font-semibold text-foreground">Password</label>
        <div className="relative mt-2">
          <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete={isRegister ? "new-password" : "current-password"} placeholder={isRegister ? "At least 8 characters" : "Enter your password"} value={password} onChange={e => setPassword(e.target.value)} onFocus={() => setTypingPassword(true)} onBlur={() => setTypingPassword(false)} className={`${fieldClass} mt-0 pr-12`} minLength={isRegister ? 8 : undefined} maxLength={128} required disabled={busy} aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-error" : undefined} />
          <button type="button" onClick={() => setShowPassword(v => !v)} disabled={busy} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-muted transition-colors duration-150 hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-hover disabled:cursor-not-allowed disabled:opacity-60" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}><EyeIcon visible={showPassword} /></button>
        </div>
        {errors.password && <p id="password-error" className="mt-1.5 text-sm text-error-text">{errors.password}</p>}
        {!isRegister && <div className="mt-2 text-right"><Link href="/forgot-password" className="rounded-sm text-xs font-semibold text-primary hover:text-primary-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">Forgot password?</Link></div>}
        {isRegister && <p className="mt-2 text-xs text-muted">Use 8–128 characters.</p>}
      </div>
      {isRegister && <ConsentDialog open={asking} busy={busy} value={consent} onChange={setConsent} errors={errors} onCancel={() => setAsking(false)} onConfirm={() => void agreeAndCreate()} />}
      {message && <p role="alert" aria-live="assertive" className="rounded-lg border border-error bg-error-bg px-3.5 py-3 text-sm leading-5 text-error-text">{message}</p>}
      <Button type="submit" disabled={busy} size="lg" className="!mt-6 abii-enter abii-enter-4 w-full">
        {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
        {busy ? (isRegister ? "Creating Your Account…" : "Signing You In…") : (isRegister ? "Create Account" : "Sign In")}
      </Button>
      <p className="!mt-6 border-t border-border/70 pt-4 text-center text-sm text-muted">
        {isRegister ? "Already have an account? " : "New to Abii? "}
        <Link className="font-semibold text-primary underline-offset-4 hover:text-primary-hover hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover" href={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link>
      </p>
    </form>
  );
}

