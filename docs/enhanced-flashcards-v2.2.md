# Enhanced Flashcards V2.2

## Content and workflows

Question and Answer retain the existing Standard and Enumeration rules. Hint and Explanation are optional trimmed strings up to 1,000 characters each. Omission preserves prior values on edit. Explicit empty text clears them. No migration or backfill is needed.

FE2.2 groups both fields in the existing manual editor. IR1.1 leaves the shared library and draft rows unchanged. IE1.1 edits validated drafts while FD1.1 appends populated support sections in Details. The scoped review job stores checked edits. Approval hashes include supplied support, while duplicate fingerprints remain question and answer based. Existing duplicate cards receive no updates.

PI2.2 offers two independent prompt switches. Both off produces Classic output. Enhanced is explicit and uses one physical line with three literal tabs, even for empty columns. Copying a prompt into an empty workflow selects its format. Existing pasted text keeps its chosen format. Classic auto and custom separators remain available.

```text
What data structure follows FIFO?	Queue	Recall the initials of FIFO.	Data structures use different rules to organize elements.
[ENUMERATION] Name two water phases.	Liquid;Gas		Changes in temperature can change how particles move.
```

SI2.2 adds preferences to the same consented upload. Both support properties are strings in the strict provider schema, with empty strings for absent content. Older responses can omit them. No extra generation requests. The 8,000-token reservation, 2,304 completion tokens, 512 framing allowance and 160,000-byte response bound remain. With support enabled the prompt requests at most ten cards per chunk and warns if that ceiling is reached with remaining capacity. This can reduce yield. Review source coverage before saving.

The shared checker handles normalization, phrase boundaries, explicit aliases, simple numeric equivalents, acronym initials, Enumeration items and combined clues. Provider support needs a source anchor. Original verbatim answer and excerpt checks remain. Quiz construction and public serialization recheck actual statements and options. Unsafe content is suppressed. Text checks can reject useful clues or miss paraphrases, translations, synonyms and indirect giveaways. A shared term cannot establish factual accuracy. Human review remains necessary.

## Session and accounting

QE-B.1 renders the question snapshot before controls, separately from generic result feedback. Confirmed grading opens it and pauses Auto-next. Collapse starts a full normal delay, doubled for wrong answers. Reopening cancels it again. Manual continuation remains available. CR1.1 reads the same snapshot inside expanded Answer Review. No later library lookup, AI call or scoring adjustment occurs.

DHL2 uses the current User.hintPeriod and QuizSession.questions[index].hintRevealed. The server identifies the owner, active unexpired session and first unanswered array index. A new adaptive attempt has another append-only index. Public questions expose availability and null hint text until authorized. Existing sessions without markers default to unrevealed. Previously delivered legacy text cannot be withdrawn.

The private no-store hint GET refreshes DHB1.1 on session entry, tab return and server reset. POST accepts only questionIndex and checks origin, authentication, ownership, eligibility and rate limits. A required snapshot transaction with majority writes marks the attempt and charges the owner. Conflicts on the owner serialize competing sessions. Conflicts on the session serialize grading and disclosure. A repeated authorized attempt returns the saved clue without another charge, including at zero balance. An aborted transaction saves neither change. A lost response can be retried. No nontransactional fallback is allowed. On deployments without transactions, new reveals fail while answering remains available. Both lookups use existing unique _id indexes. No new collection or index is required.

Ten first reveals are shared across the account. The first charge pins the study timezone and exclusive next local midnight. Settings changes cannot shorten that period. After expiry the next charge uses the then-current study zone. If changing zones puts the new midnight less than 23 hours after the prior reset, the transition period runs through the following local midnight. This can lengthen one day. Same-zone DST follows the existing study-day utility. The display can lag another active device until reconciliation. The server always decides.

## Acceptance matrix

Every entry describes the evidence available for that item. No browser, live database, AI provider, build or deployment validation was performed.

| ID | Requirement | Evidence |
| --- | --- | --- |
| 01 | Four content fields | Draft and import tests |
| 02 | Standard and Enumeration | Draft validation and parser tests |
| 03 | Optional legacy support | Absent-field projection tests |
| 04 | Existing content limits | Length and parser tests |
| 05 | 1,000 characters per support field | Boundary tests |
| 06 | Simple grounded language | Prompt inspection and anchor fixtures, provider review pending |
| 07 | Answer leakage | Direct, alias, combined, numeric and list fixtures, semantic review pending |
| 08 | Source language and grading separation | Prompt and answer code inspection |
| 09 | FE2.2 grouped support | Editor inspection |
| 10 | Editor geometry and existing controls | Source inspection, visual check pending |
| 11 | Expansion and error focus | Validation and focus branch inspection |
| 12 | Draft retention | Controlled field and dirty-state inspection |
| 13 | IR1.1 exact rows | Shared row source unchanged, visual check pending |
| 14 | Search, paging and actions | Shared components unchanged, selection tests |
| 15 | IE1.1 draft edits | Submitted allowlist and clearing tests |
| 16 | FD1.1 details | Shared optional sections inspected |
| 17 | PI2.2 prompt modal | Existing editorial modal and fallback inspected |
| 18 | Default-on preferences | Four preference combinations tested in generation |
| 19 | Original prompt policy | Generation policy regression tests |
| 20 | Enhanced four-column format | Parser tests |
| 21 | Classic and custom separators | Parser tests |
| 22 | Enumeration syntax | Newline conversion tests |
| 23 | Empty and malformed columns | Trailing tabs, CRLF and rejection tests |
| 24 | Preview and persistence | Shared parser, mocked storage checks |
| 25 | SI2.2 preferences | Upload and header wiring inspected |
| 26 | PDF, DOCX and PPTX | Shared workflow inspected, provider check pending |
| 27 | Structured output | Strict schema and mocked provider tests |
| 28 | Source provenance | Exact excerpt and forged-edit tests |
| 29 | Omit unsafe support | Malformed and unsafe field tests |
| 30 | Consent and interruption | Mocked client tests |
| 31 | Token and quota limits | Encoded budget and reservation tests |
| 32 | Owner scope, duplicates and recovery | Mocked storage and fingerprint tests |
| 33 | Unified quiz | Setup unchanged |
| 34 | QE-B.1 position | Source-order test |
| 35 | Unlimited Explanation | Local disclosure inspection |
| 36 | One authored snapshot | Builder and projection tests |
| 37 | Five renderers | Option, statement and expected-item fixtures |
| 38 | Post-grade expansion | State derivation test |
| 39 | AF1 and Hint position | Footer structure checks |
| 40 | V3.5.1 behavior | Existing isolated suite |
| 41 | DHL2 ten per account | Period and serialized-decision tests |
| 42 | DHB1.1 remaining counter | UI and balance inspection |
| 43 | Timezone boundaries | Manila, UTC and DST tests |
| 44 | First reveal charge | Decision tests |
| 45 | Free reopens | Receipt replay tests |
| 46 | Atomic accounting | Transaction source checks, MongoDB verification pending |
| 47 | Hidden hint withheld | Public projection tests |
| 48 | Cross-device races and timezone changes | Serialized mock and pinned-period tests, live race pending |
| 49 | Existing grading and retries | Existing feedback and round-priority tests |
| 50 | No support penalties | Answer and ledger write paths inspected |
| 51 | Correctness remains distinct | Separate result and question fields tested |
| 52 | Reading pause | Single countdown and pause checks |
| 53 | Manual continuation | V3.5.1 keyboard and footer tests |
| 54 | CR1.1 expanded review | Completion structure inspected |
| 55 | Historical compatibility | Snapshot and absent-field fixtures |
| 56 | Analytics, audio, scheduling and achievements | Sound tests and unchanged persistence paths |
| 57 | Palette and tokens | Semantic classes inspected |
| 58 | Five widths | Responsive class inspection, browser pending |
| 59 | Controls, artwork, modals and targets | Shared primitives inspected, touch pending |
| 60 | Wrapping and skeletons | Geometry and conditional placeholders inspected |
| 61 | Motion, keyboard and focus | Existing keyboard tests, assistive technology pending |
| 62 | Functional states | Pending, exhausted, retry and absence paths inspected, runtime pending |
| 63 | Isolated regression coverage | 101 checks passed |
| 64 | Inspection and restrictions | Local source and permitted checks only |

## Manual acceptance pending

1. Create and edit Standard and Enumeration cards. Try missing, long, revealing and cleared support. Check focus, retained drafts on failure, unchanged library rows and Details.
2. Copy all four prompt combinations. Paste Classic, custom and Enhanced examples. Include empty columns and malformed rows. Exclude explicitly, edit, page, select, retry saving and check provenance and duplicate handling.
3. With separate approval, review PDF, DOCX and PPTX generation under all preferences, cancellation, quotas, malformed responses and source fidelity.
4. Try all five renderers before and after grading. Check for answer leakage, hidden text in network payloads, free Explanation, Show/Hide Hint, manual and automatic submission, Enter, persistent actions and reading pause. Collapse and reopen during countdown. Continue manually and inspect Completion after editing the original card.
5. Exercise legacy cards and resumed sessions. Spend ten across sessions and devices, race the last unit and concurrent grading, lose a response and retry. Verify zero-balance reopens, unlimited Explanation, rollback and actual midnight rollover across timezone changes on a transaction-capable test deployment.
6. Inspect 1440, 1024, 768, 390 and 320px for natural wrapping, skeleton transitions, focus, modal scrolling, keyboard-only navigation, live announcements, touch targets and reduced motion.

## Files

### Created

- `app/api/quiz/[sessionId]/hint/route.ts`
- `components/review/use-quiz-hint.ts`
- `lib/quiz/hint-policy.ts`
- `lib/subjects/learning-support.ts`
- `scripts/enhanced-flashcards.test.ts`
- `docs/enhanced-flashcards-v2.2.md`

### Modified

- `app/api/data/export/route.ts`
- `app/api/subjects/[subjectId]/flashcards/[flashcardId]/route.ts`
- `app/api/subjects/[subjectId]/flashcards/route.ts`
- `app/api/subjects/[subjectId]/topics/[topicId]/import/route.ts`
- `components/review/quiz-completion.tsx`
- `components/review/quiz-session.tsx`
- `components/review/review-skeletons.tsx`
- `components/subjects/flashcard-details-content.tsx`
- `components/subjects/flashcard-editor-page.tsx`
- `components/subjects/flashcard-editor.tsx`
- `components/subjects/import/client.ts`
- `components/subjects/import/edit.tsx`
- `components/subjects/import/paste-editor.tsx`
- `components/subjects/import/skeletons.tsx`
- `components/subjects/import/smart-import.tsx`
- `components/subjects/import/upload.tsx`
- `components/subjects/workspace-skeleton.tsx`
- `components/ui/page-loading-skeleton.tsx`
- `lib/quiz/builder.ts`
- `lib/quiz/service.ts`
- `lib/quiz/types.ts`
- `lib/smart-import/cards.ts`
- `lib/smart-import/contract.ts`
- `lib/smart-import/generate.ts`
- `lib/smart-import/generation-policy.ts`
- `lib/smart-import/paste-parser.ts`
- `lib/smart-import/paste.ts`
- `lib/smart-import/provider.ts`
- `lib/smart-import/save.ts`
- `lib/subjects/flashcard-draft.ts`
- `lib/subjects/workspace-data.ts`
- `lib/subjects/workspace.ts`
- `models/Flashcard.ts`
- `models/QuizSession.ts`
- `models/User.ts`
- `scripts/smart-import.test.ts`
