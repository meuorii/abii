"use client";

import { Check, LoaderCircle, Send } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { buttonClassNames } from "@/components/ui/button";
import { supportCategories, validateSupportContact, type SupportContactErrors } from "@/lib/support/validation";
import { classifyContactResponse, contactFields, contactSnapshot, sameContactMessage, type ContactOutcome, type ContactSubmission, type ContactValues } from "./contact-submission";

type UncertainOutcome = Extract<ContactOutcome, { kind: "uncertain" }>;
type FormState =
  | { kind: "editable" }
  | { kind: "sending"; submission: ContactSubmission }
  | { kind: "rejected"; message: string; submission?: ContactSubmission }
  | { kind: "uncertain" | "confirm-new"; submission: ContactSubmission; outcome: UncertainOutcome }
  | { kind: "confirmed" };

const emptyValues: ContactValues = { name: "", email: "", category: "", message: "", website: "" };
const successMessage = "Thanks for reaching out. Your message has been submitted to Abii support.";
const validationMessage = "Please check the highlighted fields.";
const inputClass = "mt-2 min-h-12 min-w-0 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-base text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted disabled:opacity-100 focus:border-primary focus:ring-2 focus:ring-primary/30 aria-invalid:border-error md:px-4";
const labelClass = "block text-sm font-semibold text-foreground xl:text-[15px]";
const primaryButton = buttonClassNames({ variant: "primary", size: "lg", className: "w-full rounded-full px-5 text-sm disabled:opacity-70 md:w-auto md:px-6 xl:text-[15px]" });
const recoveryButton = buttonClassNames({ variant: "outline", className: "rounded-full" });
const feedbackMotion = "motion-safe:starting:opacity-0 motion-safe:transition-opacity motion-safe:duration-[180ms]";

function makeRequestKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function ContactForm() {
  const [values, setValues] = useState(emptyValues);
  const [errors, setErrors] = useState<SupportContactErrors>({});
  const [state, setState] = useState<FormState>({ kind: "editable" });
  const formRef = useRef<HTMLFormElement>(null);
  const warningRef = useRef<HTMLHeadingElement>(null);
  const focusField = useRef<(typeof contactFields)[number] | undefined>(undefined);
  const busyRef = useRef<AbortController | null>(null);
  const differentFrom = useRef<Readonly<ContactValues> | null>(null);
  const sending = state.kind === "sending";
  const unresolved = state.kind === "uncertain" || state.kind === "confirm-new";
  const locked = sending || unresolved;

  useEffect(() => () => {
    busyRef.current?.abort();
    busyRef.current = null;
  }, []);

  useLayoutEffect(() => {
    if (state.kind === "uncertain" || state.kind === "confirm-new") {
      warningRef.current?.focus();
    } else if (focusField.current && !sending) {
      const target = formRef.current?.querySelector<HTMLElement>(`#support-${focusField.current}`);
      focusField.current = undefined;
      target?.focus();
    }
  }, [state, sending]);

  function update(field: keyof ContactValues, value: string) {
    if (busyRef.current || locked) return;
    const next = { ...values, [field]: value };
    setValues(next);
    if (field !== "website" && errors[field] && !validateSupportContact(next).errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
    if (state.kind === "confirmed") setState({ kind: "editable" });
  }

  async function send(submission: ContactSubmission, previouslyUncertain: boolean) {
    if (busyRef.current) return;
    const request = new AbortController();
    busyRef.current = request;
    setErrors({});
    setState({ kind: "sending", submission });

    let outcome: ContactOutcome;
    try {
      const response = await fetch("/api/support/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": submission.key },
        body: JSON.stringify(submission.payload),
        signal: request.signal,
      });
      const body: unknown = await response.json().catch(() => null);
      outcome = classifyContactResponse(response.status, body, previouslyUncertain);
    } catch {
      outcome = { kind: "uncertain", reason: "unconfirmed" };
    }

    if (busyRef.current !== request || request.signal.aborted) return;
    busyRef.current = null;
    if (outcome.kind === "confirmed") {
      differentFrom.current = null;
      setValues(emptyValues);
      setState({ kind: "confirmed" });
    } else if (outcome.kind === "rejected") {
      setErrors(outcome.errors);
      focusField.current = contactFields.find((field) => outcome.errors[field]);
      setState({ kind: "rejected", submission, message: focusField.current ? validationMessage : outcome.message });
    } else {
      if (outcome.errors) setErrors(outcome.errors);
      setState({ kind: "uncertain", submission, outcome });
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyRef.current || locked) return;
    const previous = state.kind === "rejected" ? state.submission : undefined;
    const validation = validateSupportContact(values);
    const firstInvalid = contactFields.find((field) => validation.errors[field]);
    if (firstInvalid) {
      setErrors(validation.errors);
      focusField.current = firstInvalid;
      setState({ kind: "rejected", submission: previous, message: validationMessage });
      return;
    }
    if (differentFrom.current && sameContactMessage(values, differentFrom.current)) {
      focusField.current = "message";
      setState({ kind: "rejected", message: "Edit your message or contact details before starting a different request." });
      return;
    }
    void send(contactSnapshot(values, previous, makeRequestKey), false);
  }

  function startNewMessage() {
    if (state.kind !== "confirm-new" || busyRef.current) return;
    differentFrom.current = state.submission.payload;
    setErrors({});
    focusField.current = "message";
    setState({ kind: "editable" });
  }

  const message = sending ? "Sending your message to Abii support…" : state.kind === "confirmed" ? successMessage : state.kind === "rejected" ? state.message : "";
  const feedbackClass = state.kind === "confirmed" ? "bg-success-bg text-success-text" : state.kind === "rejected" ? "bg-error-bg text-error-text" : "text-muted";

  function fieldError(field: "name" | "email" | "category" | "message") {
    return errors[field] ? <p id={`support-${field}-error`} className="mt-1.5 min-w-0 text-sm text-error-text">{errors[field]}</p> : null;
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="@container/form relative grid min-w-0 gap-5 xl:gap-6">
      <fieldset disabled={locked} aria-busy={sending} className="grid min-w-0 gap-5 xl:gap-6">
        <legend className="sr-only">Contact Abii support</legend>
        <div className="grid min-w-0 gap-x-4 gap-y-5 md:@min-[512px]/form:grid-cols-2 xl:gap-x-5 xl:gap-y-6">
          <div className="min-w-0">
            <label className={labelClass} htmlFor="support-name">Your name</label>
            <input id="support-name" name="name" autoComplete="name" required maxLength={80} value={values.name} placeholder="Enter your name" onChange={(event) => update("name", event.target.value)} className={inputClass} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "support-name-error" : undefined} />
            {fieldError("name")}
          </div>
          <div className="min-w-0">
            <label className={labelClass} htmlFor="support-email">Email address</label>
            <input id="support-email" name="email" type="email" autoComplete="email" required maxLength={254} value={values.email} placeholder="Enter your email" onChange={(event) => update("email", event.target.value)} className={inputClass} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "support-email-error" : undefined} />
            {fieldError("email")}
          </div>
        </div>
        <div className="min-w-0">
          <label className={labelClass} htmlFor="support-category">What can we help you with?</label>
          <select id="support-category" name="category" required value={values.category} onChange={(event) => update("category", event.target.value)} className={`${inputClass} invalid:text-muted`} aria-invalid={Boolean(errors.category)} aria-describedby={errors.category ? "support-category-error" : undefined}>
            <option value="" disabled>Select a support topic</option>
            {supportCategories.map((category) => <option key={category}>{category}</option>)}
          </select>
          {fieldError("category")}
        </div>
        <div className="min-w-0">
          <label className={labelClass} htmlFor="support-message">Your message</label>
          <textarea id="support-message" name="message" required minLength={10} maxLength={4000} rows={4} value={values.message} onChange={(event) => update("message", event.target.value)} placeholder="Tell us what happened or what you need help with..." className={`${inputClass} block min-h-36 resize-y leading-relaxed md:min-h-40 xl:min-h-44`} aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? "support-message-error support-message-count" : "support-message-count"} />
          <div className="mt-1.5 flex flex-wrap items-start gap-x-3 gap-y-1 md:mt-2">
            {errors.message && <p id="support-message-error" className="min-w-0 flex-1 text-sm text-error-text">{errors.message}</p>}
            <p id="support-message-count" className="ml-auto shrink-0 text-xs tabular-nums text-muted">{values.message.length}/4000</p>
          </div>
        </div>
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="support-website">Leave this field empty</label>
          <input id="support-website" name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={(event) => update("website", event.target.value)} />
        </div>
      </fieldset>
      <div className="flex min-w-0 flex-col items-start gap-3 md:@min-[512px]/form:flex-row md:@min-[512px]/form:flex-wrap md:@min-[512px]/form:items-center md:@min-[512px]/form:gap-x-4">
        <button type="submit" disabled={locked} className={`${primaryButton} shrink-0`}>
          {sending ? <><LoaderCircle aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />Sending…</> : <>Send message <Send aria-hidden="true" className="size-4" /></>}
        </button>
        <p role="status" className="sr-only">{message}</p>
        {message && (
          <p aria-hidden="true" className={`flex max-w-full min-w-0 items-start gap-2 rounded-lg text-[13px] leading-relaxed md:text-sm ${feedbackMotion} ${state.kind === "confirmed" || state.kind === "rejected" ? "px-3 py-2 " : ""}${feedbackClass}`}>
            {state.kind === "confirmed" && <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />}
            <span>{message}</span>
          </p>
        )}
        {unresolved && (
          <div className={`w-full min-w-0 rounded-xl bg-warning-bg p-4 text-[13px] leading-relaxed text-warning-text md:text-sm ${feedbackMotion}`}>
            <h3 ref={warningRef} tabIndex={-1} className="font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
              {state.kind === "confirm-new" ? "Start a different message?" : "Submission could not be confirmed."}
            </h3>
            {state.kind === "confirm-new" ? (
              <>
                <p className="mt-1">Your previous message may already have been received. Starting a different submission could create another support request.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className={recoveryButton} onClick={() => setState({ ...state, kind: "uncertain" })}>Keep original message</button>
                  <button type="button" className={recoveryButton} onClick={startNewMessage}>Start new message</button>
                </div>
              </>
            ) : (
              <>
                <p className="mt-1">{state.outcome.reason === "conflict"
                  ? "Your message may already have been received. The original key cannot be reused, so check the message before deciding whether to start another request."
                  : "Your message may already have been received. Retry the same message to avoid creating another request."}</p>
                {state.outcome.message && <p className="mt-2">{state.outcome.message}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  {state.outcome.reason !== "conflict" && <button type="button" className={recoveryButton} onClick={() => void send(state.submission, true)}>Retry same message</button>}
                  <button type="button" className={recoveryButton} onClick={() => setState({ ...state, kind: "confirm-new" })}>Start a different message</button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </form>
  );
}
