import { validateSupportContact, type SupportContactErrors } from "@/lib/support/validation";

export type ContactValues = { name: string; email: string; category: string; message: string; website: string };
export type ContactSubmission = Readonly<{ key: string; payload: Readonly<ContactValues> }>;

export const contactFields = ["name", "email", "category", "message"] as const;
export const genericFailure = "We couldn't send your message right now. Please try again.";

type Uncertain = {
  kind: "uncertain";
  reason: "unconfirmed" | "processing" | "conflict" | "rate-limited" | "rejected-retry";
  message?: string;
  errors?: SupportContactErrors;
};

export type ContactOutcome =
  | { kind: "confirmed" }
  | { kind: "rejected"; message: string; errors: SupportContactErrors }
  | Uncertain;

export function sameContactMessage(a: Readonly<ContactValues>, b: Readonly<ContactValues>) {
  const left = validateSupportContact(a).values;
  const right = validateSupportContact(b).values;
  return contactFields.every((field) => left[field] === right[field]);
}

export function contactSnapshot(values: ContactValues, previous: ContactSubmission | undefined, createKey: () => string): ContactSubmission {
  if (previous && sameContactMessage(values, previous.payload) && values.website === previous.payload.website) return previous;
  return Object.freeze({ key: createKey(), payload: Object.freeze({ ...values }) });
}

export function classifyContactResponse(status: number, body: unknown, previouslyUncertain: boolean): ContactOutcome {
  const data = body && typeof body === "object" ? body as Record<string, unknown> : {};
  const message = typeof data.message === "string" && data.message.trim() ? data.message : undefined;
  if ((status === 202 && message === "Message submitted to Abii support.") ||
      (status === 200 && message === "Your message was already submitted.")) {
    return { kind: "confirmed" };
  }
  if (status === 409) {
    if (message === "This form submission key cannot be reused.") return { kind: "uncertain", reason: "conflict", message };
    if (message === "This message is already being processed. Please wait before retrying.") return { kind: "uncertain", reason: "processing", message };
  }
  if (status === 429 && previouslyUncertain) {
    return { kind: "uncertain", reason: "rate-limited", message: message ?? "Too many requests. Please try again later." };
  }
  if ([400, 403, 413, 415, 429].includes(status)) {
    const errors: SupportContactErrors = {};
    if (data.errors && typeof data.errors === "object") {
      const fields = data.errors as Record<string, unknown>;
      for (const field of contactFields) {
        const error = fields[field];
        if (typeof error === "string" && error.trim()) errors[field] = error;
      }
    }
    const detail = message ?? (status === 429 ? "Too many requests. Please try again later." : genericFailure);
    return previouslyUncertain
      ? { kind: "uncertain", reason: "rejected-retry", message: detail, errors }
      : { kind: "rejected", message: detail, errors };
  }
  return { kind: "uncertain", reason: "unconfirmed" };
}
