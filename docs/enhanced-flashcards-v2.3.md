# Enhanced Flashcards V2.3

## Format and recovery

Classic tab parsing splits on the first tab and deliberately retains later tabs as part of the answer. The V2.2 prompt only selected its matching format when the paste canvas was empty. Together these paths could merge optional content into Standard answers and reject Enumeration answers. The synthetic 90-card fixture exercises this combination.

Strict Structured is the default for a new paste and all four Copy AI Prompt combinations. Each physical line uses `[Question] … [Answer] … [Hint] … [Explanation] …`. Labels are case-sensitive and mandatory. Optional fields can be empty. Enumeration begins with `[ENUMERATION]` inside Question and uses semicolon-separated items. The parser converts items to the existing newline representation. Surrounding plain-text fences, leading BOM and blank lines are supported. Literal tabs are rejected. LF and CRLF are supported.

The scanner reserves the four labels and the Enumeration marker regardless of where they occur. A standalone bracketed token that starts with an ASCII letter and contains up to 40 ASCII letters, digits, spaces, underscores or hyphens looks like a field marker and must be recognized. Standalone single-letter indices, numeric brackets and attached expressions such as `arr[i]` remain available. Use Enhanced TSV for source content that conflicts with reserved markers. The parser reports physical line indices and never joins lines.

Enhanced TSV still uses four columns, including empty trailing columns. Classic keeps automatic and custom separators. An apparent four-column TSV batch is blocked in Classic until the learner switches formats or explicitly confirms the extra tabs belong in Classic answers. This confirmation applies to the current text and is cleared when the text or format changes. Mixed Structured and TSV signatures stop review. Preview and preparation share format dispatch and capacity limits.

Copying from a populated legacy draft requires the labeled Switch Format and Copy action in the existing modal. The draft keeps its text and switches before either clipboard result. Clipboard failure exposes the same prompt for manual copying.

Structured support errors keep otherwise valid cards in review with the original field and a diagnostic. Invalid cards cannot be selected until fixed. The check action can retain an unchanged invalid draft while other drafts are edited. Save independently validates the selected records. Classic and Enhanced TSV retain their existing validation, including explicit exclusion. The duplicate fingerprint still derives from question and answer. No schema migration is needed.

## Generation and quiz scope

The shared instructions use meaningful concepts and distinct learning objectives to determine count. They ask for concise questions and grounded answers, specific recall cues and one to three short explanatory sentences. Empty optional support retains its label in the paste prompt. The 100-card limit appears separately as a batching instruction. Smart Import keeps its existing structured JSON response, evidence checks, quotas and technical response ceilings. Deterministic text checks can miss paraphrases or indirect giveaways. Grounding and pedagogical quality still require review of real provider output.

No quiz source was changed for V2.3. This checkout still contains the pre-answer guidance panel described as removed by the V3.5.2 preservation requirement. Removal is outside this import-focused change. Existing V3.5.1 and V2.2 behavior was covered by focused regressions.

## Acceptance matrix

| ID | Requirement | Evidence |
| --- | --- | --- |
| 01 | Structured prompt default | Prompt test |
| 02 | One physical line | Grammar and multiline rejection tests |
| 03 | Exact ordered labels | Grammar tests |
| 04 | Required and optional fields | Parser tests |
| 05 | Enumeration compatibility | Parser and 90-card regression tests |
| 06 | Missing, repeated, misspelled and reordered labels | Reason-code tests |
| 07 | Malformed markers and reserved labels | Grammar tests |
| 08 | LF, CRLF, BOM, blanks and spaces | Line and fence fixtures |
| 09 | Precise line and field errors | Parser tests and preview inspection |
| 10 | No Structured fallback | Dispatch tests |
| 11 | Classic and custom separators | Existing parser tests and explicit tab override |
| 12 | Enhanced TSV | 90-card regression and V2.2 tests |
| 13 | Copy and format synchronization | UI source assertions, manual clipboard check pending |
| 14 | Format mismatch detection | Parser and UI tests |
| 15 | Capacity, duplicates and parser parity | Boundary, duplicate and mocked review tests |
| 16 | Source determines quantity | Prompt test, provider quality pending |
| 17 | No predetermined educational target | Prompt and provider request inspection |
| 18 | Meaningful coverage and redundancy | Shared policy, live output pending |
| 19 | Natural questions and gradable answers | Shared policy and existing grounding tests |
| 20 | Complete Enumeration sets | Shared policy and item validation tests |
| 21 | Specific Hints | Shared policy, live quality pending |
| 22 | Simple Explanations | Shared policy, live quality pending |
| 23 | Leakage safeguards | Existing deterministic safety and projection tests |
| 24 | Empty optional fields retain labels | All four prompt combinations tested |
| 25 | Source language | Shared policy and Unicode parsing tests |
| 26 | Pure Writing Studio | Existing canvas and navigation retained in source |
| 27 | Visible active format | UI inspection |
| 28 | Existing global prompt modal | UI inspection |
| 29 | Independent default-on preferences | Source and prompt tests |
| 30 | Paste retention and explicit exclusions | UI source and shared parser checks |
| 31 | Independent persistence | Mocked review, approval and V2.2 storage tests |
| 32 | Recoverable optional content | Mocked review, strict save and edit validation |
| 33 | Flashcard Studio presentation | Draft checkbox eligibility only, visual comparison pending |
| 34 | Smart Import integrity | Mocked provider and storage tests |
| 35 | Quiz and daily Hint behavior | Existing regression fixtures. Pre-answer guidance remains in this checkout. |
| 36 | Design system | Existing controls and semantic classes inspected |
| 37 | Five widths | Static wrapping and layout inspection, visual check pending |
| 38 | Accessibility, skeletons, motion and recovery | Existing primitives and static checks, manual check pending |
| 39 | Isolated tests | 70 passed |
| 40 | Latest source and restrictions | Workspace inspected, local checks only |

## Manual acceptance

1. Copy all four preference combinations, including a browser that denies clipboard access and a populated Classic draft. Check consent to switch, text retention and manual-copy fallback.
2. Generate from short and long sources. Check coverage, quantity, labels and example consistency. Paste Standard, Enumeration, legacy TSV and Classic content. Correct or explicitly exclude malformed lines.
3. Review one invalid Hint and one invalid Explanation. Edit or clear the support, confirm selection becomes available, save and inspect View Details. Check duplicate identity and lost-response recovery.
4. Review approved Smart Import file types with live provider access when authorized. Inspect evidence and educational quality and check incomplete coverage messaging.
5. Inspect 1440, 1024, 768, 390 and 320px with keyboard, touch and reduced motion. Check visual wrapping, labels, counts, focus and modal behavior. Confirm saved Standard and Enumeration cards remain usable in Review.

TypeScript, focused ESLint, Git diff checks and 70 isolated tests passed. Browser, provider and database checks remain pending.

## Changed files

- `lib/smart-import/structured-record.ts` (created)
- `lib/smart-import/structured-prompt.ts` (created)
- `scripts/structured-import.test.ts` (created)
- `docs/enhanced-flashcards-v2.3.md` (created)
- `app/api/subjects/[subjectId]/topics/[topicId]/import/route.ts`
- `components/subjects/flashcard-studio-rows.tsx`
- `components/subjects/import/client.ts`
- `components/subjects/import/edit.tsx`
- `components/subjects/import/paste-editor.tsx`
- `components/subjects/import/review.tsx`
- `lib/smart-import/cards.ts`
- `lib/smart-import/contract.ts`
- `lib/smart-import/generation-policy.ts`
- `lib/smart-import/paste-parser.ts`
- `lib/smart-import/paste.ts`
- `lib/smart-import/provider.ts`
- `lib/subjects/learning-support.ts`
- `scripts/enhanced-flashcards.test.ts`
- `scripts/paste-import.test.ts`
- `scripts/smart-import-learner.test.ts`
- `scripts/smart-import.test.ts`
