# Enhanced Flashcards V2.4 — Learning Support Restoration & Import Reliability

## Findings and restoration reference

Local main and the retained origin/main tracking reference both pointed to `34c8b8491a35a9dbb696eb90a7ad2bedcc2ada01` at inspection. Live read-only remote inspection could not resolve github.com. The working tree held later V2.3 changes, including the retired Hint route and post-answer-only Explanation. The last committed Hint backend and disclosure are in `74601e434373d5c4b2109f78356b31ae1b98be2e`. The full historical source at `34c8b84` includes the current Pure Focus layout introduced by `60a1178b41338eefd2730a6c7f191d845b6abd0c`.

The previous support check matched text against distractors, proposed answers and short answer words, which incorrectly treated incidental overlap as disclosure. The current V2.3.1 snapshot withheld all learning support while answering. The import review carried some malformed support, but the parser treated similar TSV issues as invalid rows. Smart Import could omit fields and there was no way to apply a batch of field-only corrections.

V2.4 restores the historical footer button, lightbulb icon, remaining-count badge and the disclosure above session preferences. The existing Explanation disclosure again appears when the question has approved guidance. The restored Hint route corrects the MongoDB variable reference from `$q.answered` to `$$q.answered`. The client blocks submission during a reveal and applies the result only to its matching attempt. Historical transaction and rate-limit boundaries, authenticated ownership, the ten-per-study-day limit, first-unanswered attempt eligibility, idempotent replay and timezone reset policy are retained. No account balances or historical flags are reset by this change.

## Support and grading

Hint text is delivered only through the allowance endpoint or restored from the matching historical reveal during resume. The endpoint reads immutable quiz content. The same transaction marks the question and accounts for the reveal. Concurrent reveals contend on the owner and quiz document, so the last slot cannot be claimed twice. These semantics are covered by static inspection and a serialized mock. Database transaction behavior remains pending. Attempts created while hints were disabled may have no Hint snapshot. Those attempts remain valid without reconstructing content from mutable cards.

An optional internal `explanationMode` on flashcards and quiz attempts has values `guided` and `after-answer`. Missing mode means unverified legacy and stays after-answer. Pasted or generated guidance requests guided validation. Authors and draft reviewers can explicitly choose after-answer for a rationale. Server validation checks actual attempt context again before publishing guidance. Existing answer-bearing text remains private until the learner obtains a server-confirmed grade. Explanation is free and the existing graded reading pause and manual continuation remain functional. Future attempt indices cannot be submitted out of order to unlock results. Existing successful grade retries remain idempotent.

The shared check allows ordinary source and distractor vocabulary, handles short grammatical answers in context, and detects explicit selection, repeated questions, key terms used as direct identification, completed arithmetic and full enumeration disclosure. It can still miss indirect paraphrases, corrected syntax in a new wording or semantic equivalence. Ambiguous hints should be rewritten and uncertain explanations can be left after-answer. Support timing changes do not participate in the material change test that controls history resets.

## Prompt, formats and repair

The existing clipboard builder still supports both modes and coverage settings. It asks to preserve in-scope originals, supplied keys and printed choice order. A requested count includes the originals first and uses new matched practice to fill the balance. Comprehensive coverage stays within the named topic. The prompt asks for meaningful clues and practical concepts the learner can apply without being told the answer. It separates disputed representable items into an explicitly labeled review block. Learners must inspect those items before importing them separately. Abii cannot infer that an ordinary supported record is disputed from the unchanged import grammar. Unrepresentable items stay outside the import blocks.

Strict Structured, Enumeration and Custom Choices, Classic, and Enhanced TSV retain their existing grammar and limits. Records with invalid structure remain blocked. Valid records with support problems remain available for individual repair. Draft Review shows source reference, field, reason and original text. A learner can change or clear the text or move a suitable Explanation to after grading. The copy repair prompt includes only flagged fields and necessary question context. Its JSON response accepts only known unique draft IDs and their current flagged fields. Changing a different field, supplying duplicate references or providing an extra property rejects the response. The ordinary review check revalidates edits and save validates approved cards independently. Duplicate identity still uses Question and Answer. Nothing is sent to an AI from repair.

Smart Import retains its existing provider schema, source evidence checks, quotas, preparation and approval pipeline. Text whose evidence or suitability cannot be verified remains in review for explicit correction. The shared policy has no extra inference calls. Explanation classification is stored and exported alongside existing support. No migration is needed.

## Manual acceptance

1. On a supported test deployment, reveal a safe Hint on each of the five renderers. Check button, disclosure, balance, exhausted and error states and restored state after resume. Verify the tenth unit across tabs and devices, retry after a lost response, and check local midnight and a timezone change. Try an unauthorized or future question request and confirm it consumes no units.
2. Create an approved guided Explanation, an explicit after-answer rationale and a legacy card without mode. Inspect active payloads, answer correctly or incorrectly, and resume and complete the round. Check that opening support does not submit, advance or change scoring. Check Auto-submit, Auto-next, reading pause and manual continuation.
3. Give the external AI a Functions of Noun reviewer with ten originals and request fifty. Check that the ten original items and keys are preserved, forty additional records use matching in-scope patterns, unrelated Types of Noun items are absent and disputed records are clearly separated. This acceptance requires inspecting actual external output.
4. Paste well-formed, support-flagged and structurally invalid records together. Repeat with Enhanced TSV and a legacy Classic batch. Try editing, clearing, after-answer classification, clipboard fallback, JSON repair, duplicate or unknown IDs and selective approval. Verify that unaffected records and their source metadata remain intact.
5. Inspect 1440, 1024, 768, 390 and 320px, including long choices, keyboard-only navigation, live announcements and reduced motion. Confirm the historical Hint layout, Explanation disclosure, repair modal, persistent footer and skeleton transitions.
6. With separately approved live access, sample existing Smart Import extraction, generated guidance, evidence validation, quota and save recovery. Compare masteries and scheduled reviews before and after a support-only edit.

## Verification

TypeScript, targeted ESLint, Git diff checks and 106 isolated tests passed. No browser, application server, provider, database, production build or deploy was executed. The 50-card Functions of Noun scenario was verified as a prompt and parser contract, with external output quality still pending.

## Changed areas

- Authoring and storage: `lib/subjects/learning-support.ts`, `flashcard-choices.ts`, `flashcard-draft.ts`, workspace contracts, Flashcard schema, its owned create/edit routes and account export. The manual and draft editors share `components/subjects/explanation-timing.tsx`.
- Import: shared prompt policy, parser, draft contracts, candidate validation, persistence, import client and Review. Targeted repair lives in `lib/smart-import/support-repair.ts` and `components/subjects/import/support-repair-dialog.tsx`.
- Review: historical Hint route, `lib/quiz/hint-policy.ts`, `components/review/use-quiz-hint.ts`, quiz builder, session service, attempt schema, public types and related skeletons.
- Regression coverage: `scripts/learning-support-v24.test.ts`, `enhanced-flashcards.test.ts`, `custom-choices.test.ts`, `reviewer-fidelity.test.ts` and closely related existing suites.

