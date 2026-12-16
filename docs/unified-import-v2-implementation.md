> Historical record. Superseded by [Import Studio V3](import-studio-v3.md).

# Unified Import Studio V2

Topic Detail now has one **Add Flashcards** dropdown. **Create manually** opens the existing topic-locked editor. **Paste & Import** opens a deterministic editor. **Import from File** opens Smart Import when the server permits generation. A paused provider leaves the first two options available.

The [V2 specification](wireframes/learner-v3/unified-import-v2/FUNCTIONAL_SPEC.md) governs the workspace. The [Smart Import V1 record](smart-import-v1.md) still describes extraction, provider setup, quotas, TTL indexes and deployment requirements. Its original layout and completion screen have been superseded. The reference packages remain unchanged.

## Implementation map

The topic route is `/subjects/[subjectId]/topics/[topicId]`. Its child routes use the existing learner shell, an owned subject and topic, optional folder ancestry and a deterministic return destination.

| Area | Files | Responsibility |
| --- | --- | --- |
| Topic entry | `components/subjects/{topic-detail-client,workspace-controls,workspace-skeleton}.tsx` | The existing Options disclosure supports navigation links, a labeled primary trigger and an unavailable item. The toolbar skeleton reserves one creation action. |
| Pages | `app/(authenticated)/subjects/[subjectId]/topics/[topicId]/import/page.tsx`, new `paste/{page,loading}.tsx` alongside `import/`, new `components/subjects/import/workspace-page.tsx` | Shared authenticated destination lookup and navigation. Only the file page reads provider availability. |
| Workflow | `components/subjects/import/{smart-import,upload,skeletons}.tsx`, new `steps.tsx`, `layout.ts`, `client.ts` in the same directory | IS2.1 Editorial Segments, SU2.2 Full-width Editorial, SP2.2 Horizontal Processing Grid and IC2.1 Direct Return + Toast. |
| Paste | New `components/subjects/import/paste-editor.tsx`, `lib/smart-import/{paste-parser,paste}.ts` | PI3.1 Pure Writing Studio, clipboard fallback, local preview, authoritative parse and temporary review. |
| Review | `components/subjects/flashcard-studio-rows.tsx`, `components/subjects/import/{review,edit}.tsx` | IR2.1 Pure Library Studio shares the actual saved-card row. Draft mode takes selection and removal callbacks. Library mode retains saved-card handlers. |
| API and storage | `app/api/subjects/[subjectId]/topics/[topicId]/import/route.ts`, `lib/smart-import/{contract,cards,save}.ts` | Existing owned job API, typed draft validation, duplicate checking, approval and persistence. |
| Tests | `package.json` (`test:unified-import`), `scripts/unified-import-entry.test.ts`, `scripts/paste-import.test.ts`, `scripts/smart-import-{learner,storage}.test.ts` | Entry, format parsing, shared presentation and mocked persistence. |

### Parsing and privacy

The editor previews after a short typing debounce. **Copy AI Prompt** copies the approved instructions only. A failed clipboard operation exposes selectable text. Pasting or changing format never calls a model. **Review Flashcards** submits the source text, format and explicit invalid-row exclusion decision to Abii for server validation. Both client and server use the same bounded parser.

- Automatic detection prefers literal tabs and newlines. Splitting at the first tab keeps later tabs in the answer. Automatic detection also checks vertical bars and commas, including semicolon-separated records. Where punctuation is ambiguous, choose the separators explicitly. Unquoted comma detection requires at least two valid pairs and at least one comma followed immediately by a non-space character. Choose comma explicitly for a single unquoted pair. Choose semicolon explicitly for tab-separated fields with semicolon-separated records.
- **Import format** supports tab, comma, vertical bar or a literal custom field separator and newline, semicolon or a literal custom record separator. Quoted CSV accepts escaped double quotes and commas inside a quoted field. Keep each CSV record on one physical line. Empty or conflicting delimiters and malformed records produce feedback.
- A leading BOM and CRLF are normalized. One unambiguous surrounding plain-text code fence is accepted. The editor retains the original text and format while the tab is open. Source labels refer to pasted rows. Corrections and explicit exclusions happen before review. Back from review asks before discarding draft changes and selections.
- The parser allows 2,200,000 UTF-8 bytes, 200 rows and 100 valid cards per batch. These limits fit the existing 100-card writer and the 2,000-unit question and 5,000-unit Standard answer schema. Custom separators allow up to 16 UTF-16 code units. The route also enforces the 3,800,000-byte JSON request envelope, including escaping. Split oversized batches. No subscription or lifetime quota was added.
- Unmarked rows start as Standard. In Tab + New line format, the exact `[ENUMERATION]` prefix creates an Enumeration draft. For example, type `[ENUMERATION] What are the three common states of matter?`, insert a literal tab, then type `Solid;Liquid;Gas`. The parser removes the prefix and stores the trimmed items on separate lines. The question should state the expected count. The shared validator checks the actual list, not numbers written in the question.
- Use 2–10 unique items, up to 120 characters per item and 400 characters in total, counting the line breaks that join items. Empty, repeated, oversized or malformed items invalidate the row. Correct the row or explicitly exclude it. If you select incompatible delimiters for marked rows, switch to Tab + New line before reviewing. Explicit Enumeration editing remains available for pasted drafts. The existing 120-character Standard answer limit for quiz eligibility still applies independently of storage validation.
- **Copy AI Prompt** now asks for self-contained definition-to-term recall, concise answers and comprehensive, faithful coverage. It produces mixed Standard and marked Enumeration rows in one plain-text code block for pasting back into Abii.
- The API discards raw request buffers. Draft text renders as text. Avoid logging request bodies, excerpts, file names or credentials in deployment infrastructure. The server retains normalized drafts and truthful row references in the existing expiring job. It does not store a separate clipboard or original document. The active link, unsaved edits, selections and original paste remain tab-local. Leaving or refreshing can lose that state.

### Persistence and operations

`POST /api/subjects/[subjectId]/topics/[topicId]/import?job=<uuid>&action=paste` uses the existing trusted origin, authenticated account and owner-scoped subject and topic checks. The server parses the request, validates each card, compares it with its batch and destination and assigns stable IDs. A separate paste intake guard permits eight attempts per learner per minute. Draft operations share the existing abuse-prevention guard. Paste jobs do not set the AI attempt flag, reserve provider tokens, call extraction or consume the learner's generation allowance. They do not require Groq credentials.

Both flows use the existing `check` and `save` actions. A server-owned draft determines which IDs, sources and type changes are valid. Exact normalized question and answer matches are excluded. Same-question alternatives are possible matches, initially unchecked. Explicit Select all includes them. Enumeration comparison ignores item order. The server repeats duplicate checks before insertion.

The job key scopes an approval to its owner and destination. The approval digest binds selected IDs, questions and answers, plus types for paste. The file digest remains compatible with V1. The writer serializes with manual creation through the subject revision in the primary transaction. The fallback for unsupported transactions uses the same server-issued IDs, an exclusive writer, import fingerprints and reconciliation by confirmed ID. It lacks multi-collection transaction isolation. Use a replica set for strongest consistency. The existing 24-hour deadline applies even before MongoDB TTL cleanup. A confirmed save clears review content and retains a compact receipt for retries until expiry.

Keep the review tab open after a partial or uncertain response. Retry the same selection under the same key. A definite pre-write rejection allows correction. A fully confirmed response returns to Topic Detail with the actual saved and skipped outcome. When nothing was added, feedback is informational. Inserts follow the existing achievement event, badge evaluation, path revalidation and notification refresh paths. Review history and mastery are never synthesized.

No new package, database collection, index, migration, provider or environment variable is required. The existing application authentication and canonical origin, database connection, TTL and import fingerprint indexes remain prerequisites. Preserve the [V1 operator checks](smart-import-v1.md#operator-checklist-before-activation) before enabling file generation. Pausing AI can prevent new generation while a valid completed review remains savable. Admin controls, auditing, provider selection, extraction and AI quotas retain their V1 contracts.

## Layout, motion and accessibility

Principal regions span the available workspace. The standard Subjects hero retains the official mascot, artwork readiness gate and 180/240/280px mobile, tablet and desktop minimum heights. Workflow segments form a noninteractive ordered list with a current step, check marks and numbers. Processing reflects the streamed stages, with the last known stage on interruption. It uses four equal cells where space permits and two columns on smaller panels. The footer stacks primary action first in narrow containers.

Draft rows reuse the library’s 16px gap, rounded border, 16/20px padding, 15px semibold question and blush answer panel. Enumeration keeps its three-item preview and complete modal answer. PaginatedCollection slices ten at a time. The original collection, edited state and selection live outside the visible page. Skeletons cover the hero, steps, editor, processing, selection header, matching card regions, actions and pagination. Unknown review counts use the page-size ceiling. The existing ScrollReveal and StaggerItem components retain observer fallback, focus reveal, reduced motion and 120ms offsets capped at 240ms.

**Contrast audit.** The [existing token audit](smart-import-v1-acceptance.md#contrast-audit) applies to these unchanged pairs. Foreground on white measures 14.61:1 and muted on white 6.39:1. White text on primary pink measures 2.60:1, hover 3.08:1 and pressed 3.81:1. Pink on blush measures 2.24:1, affecting hero text and the shared answer panel. The neutral border on white measures 1.32:1. These approved pairs retain known text and control contrast limitations. Labels, glyphs, native states and focus indicators supplement color. This is a token-level review. No WCAG or rendered contrast certification is implied.

## Enumeration Import V3 verification

`npm run test:unified-import` passed 48 isolated checks for the V3 handoff. The new cases exercise mixed types, malformed marked rows, conflicting delimiters, order-independent duplicate checks, both existing Enumeration quiz builders, and type preservation through mocked write retries. The browser and live persistence checks below remain manual.

## Unified Import V2 verification

The two combined runs cover 103 tests. Focused runs below overlap those suites. No browser, Playwright, application server, live database, migration, index creation, AI request, production build or deployment was used for this handoff.

| Command | Result |
| --- | --- |
| `npm run test:unified-import` | 45 passed across 35 Smart Import regressions and 10 paste and entry tests |
| ESLint on all changed and added TypeScript, TSX and MJS files | Passed |
| `node --conditions=react-server --import ./scripts/register-typescript.mjs --test scripts/subjects-v3.test.mjs scripts/learner-style-compliance.test.ts scripts/skeleton-system.test.ts lib/quiz/distractors.test.mjs lib/quiz/finish-response.test.mjs scripts/study-day.test.ts` | 58 passed |
| `npm run typecheck` | Passed without emitting a build |
| `git diff --check` | Passed |
| `node --conditions=react-server --import ./scripts/register-typescript.mjs --test scripts/unified-import-entry.test.ts scripts/subjects-v3.test.mjs` | 20 passed, covering the entry, manual editor, topic ancestry, pagination, layout and artwork contracts |
| `node node_modules/eslint/bin/eslint.js components/subjects/topic-detail-client.tsx components/subjects/workspace-controls.tsx scripts/unified-import-entry.test.ts` | Passed |
| `node --conditions=react-server --import ./scripts/register-typescript.mjs --test scripts/smart-import-learner.test.ts scripts/learner-style-compliance.test.ts scripts/skeleton-system.test.ts scripts/subjects-v3.test.mjs` | 50 passed, including the same 18 Subjects regressions as the first command |

## Requirement status

Numbers match the [64-item approval checklist](wireframes/learner-v3/unified-import-v2/APPROVAL_CHECKLIST.md). **Source** means implemented and inspected statically. **Isolated** means the indicated behavior also has a passing local test using pure functions, fixtures or mocks. **Manual** means the implementation is present and the main acceptance criterion requires a running application. Visual, interaction and live integration acceptance remain pending across the table.

| ID | Status | Implementation or evidence |
| --- | --- | --- |
| 01 | Source | IS2.1, SU2.2, SP2.2, PI3.1, IR2.1 and IC2.1 are mapped above. |
| 02 | Source | One Add Flashcards dropdown in the approved order. The entry test checks all three destinations. |
| 03 | Isolated | Manual editor route, validation and return helpers pass Subjects tests. Saved rows keep their original handlers. |
| 04 | Source | Owned topic child pages share ancestry lookup. The sidebar is unchanged. |
| 05 | Source | Import from File uses the existing generation endpoint and engine. |
| 06 | Isolated | Paste bypasses file availability, provider calls, AI reservations and attempt metrics. |
| 07 | Source | Both methods use ReviewList, common card checks and the existing bulk writer. |
| 08 | Source | Only relevant warnings accompany the workflow. No stats, sidebars or completion dashboard. |
| 09 | Source | WorkflowSteps uses one white list and a blush active segment. |
| 10 | Source | File uses four steps and paste uses three. |
| 11 | Source | Completed checks, numbered steps, weight and aria-current communicate state. |
| 12 | Source | Screen and save states drive the noninteractive steps. |
| 13 | Source | A full 12-column grid replaces the previous reading caps. |
| 14 | Manual | Equal step cells wrap. Check all widths and increased text size. |
| 15 | Manual | Flexible heights and stacking are implemented. Check overflow and targets on narrow panels. |
| 16 | Source | WorkspaceFrame and LearnerNavigation preserve the owned destination and parent links. |
| 17 | Source | Upload presents a single full-width document surface. |
| 18 | Isolated | File type and decimal byte limits are tested. Picker and drop interactions need manual checks. |
| 19 | Source | File metadata, replacement, removal, consent reset and disabled generation are wired. |
| 20 | Isolated | Explicit generation sends consent and a file through mocked fetch. Selection handlers only set local state. |
| 21 | Isolated | V1 signature, archive, XML and extraction guards remain on the file path. |
| 22 | Manual | Processing uses a single adaptive four-stage surface. Verify actual spacing and motion. |
| 23 | Isolated | Split stream events update real stages. A status alone cannot signal success. |
| 24 | Isolated | Mocked reconnect reads the same job without another generation POST. Manually check interruption and cancellation. |
| 25 | Isolated | Existing leases, deadlines, reservations and reconciliation stay on the file path. |
| 26 | Manual | Unavailable, auth, format, timeout, quota and provider failures have recovery controls. |
| 27 | Source | File evidence and skipped-range warnings flow through review and details. |
| 28 | Manual | PI3.1 uses one full-width labeled writing surface. Check the mobile keyboard. |
| 29 | Manual | Clipboard success awaits the write. Denial exposes a selectable prompt in Modal. |
| 30 | Source | The supplied prompt specifies literal tabs, newlines, source fidelity and incomplete coverage. |
| 31 | Isolated | Automatic detection prioritizes tabs and supports explicit resolution of ambiguous input. |
| 32 | Source | Collapsed format disclosure supports named and literal custom separators. |
| 33 | Isolated | The parser normalizes BOM and line endings, checks fences and keeps Unicode. |
| 34 | Isolated | Quoted commas, escaped quotes, conflicting delimiters and malformed rows are checked. |
| 35 | Manual | Debounced count, validation feedback, Clear and discard safeguards need interaction checks. |
| 36 | Isolated | Original text and format remain local. Row issues require correction or explicit exclusion. |
| 37 | Isolated | Unmarked rows import as Standard. Marked Tab + New line rows and explicit paste edits validate Enumeration through the shared schema. |
| 38 | Isolated | The server enforces text, row, batch and request bounds. Draft text uses React text nodes. |
| 39 | Manual | Back warns before replacing reviewed drafts and retains the paste in the current tab. Verify browser history. |
| 40 | Source | IR2.1 has one count and selection toolbar above rows, pagination and bottom actions. |
| 41 | Manual | FlashcardStudioRows is shared. Compare both library views with the draft view for visual regression. |
| 42 | Source | The same row implements the type, divider, question, answer panel and spacing in both modes. |
| 43 | Source | parseEnumeration supplies three previews and overflow count. FlashcardDetailsContent exposes the full answer. |
| 44 | Source | Typed props separate draft Remove from library Delete. Draft changes call the review API. |
| 45 | Manual | Global editorial dialogs show source details and validation. Check Escape, focus restoration and scroll lock. |
| 46 | Isolated | Eligible selection excludes exact duplicates and defaults possible matches to unchecked. |
| 47 | Isolated | Selection state is collection-wide. Check the native mixed checkbox and explicit inclusion of possible duplicates manually. |
| 48 | Isolated | Ten-card slicing, edits, selections and clamping after removal have local coverage. |
| 49 | Source | Coverage, AI caveat, expiry, duplicates and row evidence appear in context. |
| 50 | Manual | Check distinct empty, all duplicate, removed, no selection, validation, expired and lost-access states. |
| 51 | Source | The eligible selected count controls Save. Dirty navigation invokes a guard. |
| 52 | Isolated | The route checks origin, session, owned destination and bounded input. The writer rechecks validation and matches. |
| 53 | Isolated | Scoped job, approval digest, writer claim and stable IDs protect repeated saves. |
| 54 | Isolated | Retry payloads retain identical IDs and edits. Partial or uncertain outcomes lock changes. |
| 55 | Isolated | The writer reconciles saved, skipped and unresolved IDs. Recoverable errors retain review state. |
| 56 | Manual | IC2.1 returns to the topic with confirmed counts. Verify one toast, informational all-skipped feedback and no early redirect. |
| 57 | Manual | Existing event, badge, cache and notification paths are retained. Verify actual counts and review eligibility. |
| 58 | Isolated | Admin configuration and audits are untouched. The AI attempt filter excludes paste jobs. |
| 59 | Isolated | Normalized reviews expire. Raw inputs are transient. Reviewed saves do not depend on new generation. |
| 60 | Manual | Existing Onest, hero, mascot and semantic controls are reused. Verify the rendered geometry. |
| 61 | Manual | Keyboard, focus, announcements and 44px targets have source coverage. See contrast limitations above. |
| 62 | Manual | Shared skeleton geometry covers both editors, processing and both review modes. Observe artwork readiness and scroll stability. |
| 63 | Manual | Existing reveal, stagger, reduced-motion and observer fallback logic remains in use. Verify live transitions. |
| 64 | Source | Source and references were inspected. Static and isolated verification is recorded here. Five-width runtime acceptance remains pending. |

## Manual acceptance checklist

Use isolated synthetic accounts and materials in an approved test environment. These checks are pending. Repeat the complete manual, paste and file journeys at **each** width with normal and reduced motion.

| Width | Inspect at this width |
| --- | --- |
| 1440px | Verify full-width upload, editor and single-column review within the expanded shell, equal processing cells and aligned footer actions. |
| 1024px | Verify real sidebar space, toolbar wrapping and dropdown anchoring. Check filename wrapping, source excerpts and the absence of an empty side column. |
| 768px | Verify tablet hero, breadcrumbs, contextual back destination and format control wrapping. Check full-width rows and modal scrolling. |
| 390px | Check mobile back control, picker, touch dismissal, textarea with on-screen keyboard, processing fallback and primary-first action order. |
| 320px | Increase text scale. Use long unbroken terms, filenames and answers. Check all labels, 44px targets, focus rings, stacked actions and horizontal overflow. |

1. **Entry and regression.** Open a topic with and without folder ancestry. Open Add Flashcards with touch, Enter, Space and arrows. Check order, Home/End, Escape focus return, outside dismissal and Tab exit. Pause file import. Confirm manual creation and Paste still work. Check the locked topic editor, saved View/Edit/Delete actions, Subject Detail, filters and Study Topic.
2. **Paste.** Try empty and whitespace input. Allow and deny clipboard access. Compare the copied prompt with the specification and check fallback selection. Paste tab/newline, BOM, CRLF, Unicode, one plain fence, quoted commas, pipes, semicolons, custom delimiters and mixed invalid rows. Correct errors or explicitly exclude them. Verify counts, format conflicts, oversized input, Clear and discard confirmations. Inspect requests for AI independence.
3. **File.** In a controlled fixture environment, browse and drop valid PDF, DOCX and PPTX files. Check selection alone sends nothing. Replace and remove after consent. Test multiple files, oversized, encrypted, corrupt, image-only and unsupported inputs. Verify consent, limit text, provider disclosure, streamed progress, cancellation and reconnect with the original job. Exercise timeout, quota, provider errors and omitted sections.
4. **Shared review.** Use 21 cards. Compare library and draft geometry, view complete answers and original evidence, explicitly convert a pasted draft to Enumeration, edit it and test invalid items. Check initial duplicate states, Select all across pages, mixed and zero selection, removal on page three and clamping to page two. Distinguish empty results, all duplicates and all removed. Confirm Back preserves the paste and format after warning about replaced changes.
5. **Security and save.** With authorized synthetic fixtures, check expired review, lost session, wrong topic and a concurrent manual addition. Pause AI after generation. Exercise a definite rejection, double-click, interrupted response, partial write and identical retry. Verify locks, counts and no repeated inserts. Verify direct return and one toast after confirmation, including all-skipped info. Check topic count, active recall eligibility, mastery, achievements and notification refresh.
6. **Accessibility and loading.** Review skeleton-to-content alignment, image failure, keyboard focus across pages and modals, Escape and scroll restoration. Check announcements for each status, error and mixed selection. Confirm no synthetic progress, repeated row reveal on selection, detached footer or nested page scrollbar.
