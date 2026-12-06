import assert from "node:assert/strict";
import { test } from "node:test";
import { classifyContactResponse, contactSnapshot, sameContactMessage, type ContactValues } from "../components/landing/support/contact-submission";
import { findGuide, helpCategories, supportFaqs } from "../components/landing/support/support-content";
import { resolveHelpSelection } from "../components/landing/support/support-navigation";

const values: ContactValues = { name: "Alex Student", email: "alex@example.com", category: "Flashcards", message: "Can you help me edit my cards?", website: "" };

test("help navigation resolves defaults, invalid IDs, and mismatched categories", () => {
  assert.equal(helpCategories.length, 6);
  assert.equal(helpCategories.flatMap((category) => category.guides).length, 18);
  assert.equal(resolveHelpSelection().guide.id, "create-account");
  assert.equal(resolveHelpSelection("unknown", "unknown").category.id, "getting-started");
  assert.equal(resolveHelpSelection("getting-started", "standard-flashcard").guide.id, "create-account");
  assert.equal(resolveHelpSelection("getting-started", "verify-email").guide.id, "verify-email");
});

test("every original FAQ reference resolves to a guide in its category", () => {
  assert.equal(supportFaqs.length, 8);
  for (const faq of supportFaqs) {
    assert.ok(faq.guideId);
    const related = findGuide(faq.guideId);
    assert.ok(related);
    assert.deepEqual(resolveHelpSelection(related.category.id, faq.guideId), related);
  }
});

test("an unchanged logical retry retains the exact immutable payload and UUID", () => {
  const draft = { ...values, name: "  Alex  Student  ", email: "ALEX@example.com" };
  const first = contactSnapshot(draft, undefined, () => "first-key");
  assert.ok(Object.isFrozen(first.payload));
  draft.name = "Someone else";
  assert.equal(first.payload.name, "  Alex  Student  ");
  assert.equal(contactSnapshot(values, first, () => "unexpected-key"), first);
  assert.ok(sameContactMessage(values, first.payload));
});

test("corrected or genuinely different payloads get a new key", () => {
  const first = contactSnapshot(values, undefined, () => "first-key");
  const corrected = { ...values, message: "I need help changing a hint." };
  assert.equal(sameContactMessage(corrected, first.payload), false);
  const next = contactSnapshot(corrected, first, () => "second-key");
  assert.equal(next.key, "second-key");
  assert.deepEqual(next.payload, corrected);
});

test("only matching acknowledgements confirm a submission", () => {
  assert.deepEqual(classifyContactResponse(202, { message: "Message submitted to Abii support." }, false), { kind: "confirmed" });
  assert.deepEqual(classifyContactResponse(200, { message: "Your message was already submitted." }, true), { kind: "confirmed" });
  for (const status of [200, 202, 502, 503]) {
    assert.deepEqual(classifyContactResponse(status, null, false), { kind: "uncertain", reason: "unconfirmed" });
  }
});

test("processing and conflicting keys keep distinct unresolved outcomes", () => {
  const processing = "This message is already being processed. Please wait before retrying.";
  const conflict = "This form submission key cannot be reused.";
  assert.deepEqual(classifyContactResponse(409, { message: processing }, false), { kind: "uncertain", reason: "processing", message: processing });
  assert.deepEqual(classifyContactResponse(409, { message: conflict }, true), { kind: "uncertain", reason: "conflict", message: conflict });
});

test("rate limits and validation on retry retain previous uncertainty", () => {
  const rate = { message: "Too many attempts. Please wait and try again." };
  assert.equal(classifyContactResponse(429, rate, false).kind, "rejected");
  assert.deepEqual(classifyContactResponse(429, rate, true), { kind: "uncertain", reason: "rate-limited", ...rate });
  const rejected = { message: "Please check the highlighted fields.", errors: { email: "Use a valid email." } };
  assert.deepEqual(classifyContactResponse(400, rejected, false), { kind: "rejected", ...rejected });
  assert.deepEqual(classifyContactResponse(400, rejected, true), { kind: "uncertain", reason: "rejected-retry", ...rejected });
});
