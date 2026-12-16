> Historical record. Superseded by [Import Studio V3](import-studio-v3.md).

# Smart Import V1 acceptance record

See the [implementation, changed files and operator prerequisites](smart-import-v1.md) and the [original checklist](wireframes/learner-v3/smart-import-v1/APPROVAL_CHECKLIST.md). This record distinguishes code and simulated checks from deployment acceptance. All manual boxes are intentionally open.

## Checks performed

| Check | Result and scope |
| --- | --- |
| `npm run typecheck -- --incremental false` | Repository TypeScript, no emit |
| Local ESLint on changed and newly created TS, TSX and MJS sources | Focused lint |
| `npm run test:smart-import` | 31 isolated tests. Seven extraction and pipeline tests, eight provider, grounding, API contract and compatibility tests, five storage tests, six learner tests and five Admin tests |
| `node --conditions=react-server --import ./scripts/register-typescript.mjs --test scripts/learner-style-compliance.test.ts scripts/skeleton-system.test.ts lib/quiz/distractors.test.mjs lib/quiz/finish-response.test.mjs scripts/study-day.test.ts` | 40 isolated regressions |
| `git diff --check` | Tracked changes checked for whitespace errors |

The document tests construct synthetic PDF and ZIP packages in memory. Provider tests use injected responses. Quota tests intercept driver writes after Mongoose query casting. Save tests simulate transaction callbacks, duplicate races and ambiguous partial writes. The real quiz builder and mastery calculator receive synthetic card rows and empty history. Authorization checks include source inspection of the route, invalid administrator credentials and mocked ownership lookups. They do not establish live session, transaction or index behavior. The database-backed repository suites were excluded. No Playwright, browser, server, database, live AI request, production build or deployment was used.

### Contrast audit

Calculated from design-system sRGB token values. These are color-pair calculations without rendered text, opacity, focus geometry or platform effects.

| Pair | Ratio |
| --- | --- |
| Foreground on white / hero | 14.61 / 12.55 |
| Muted text on white | 6.39 |
| Success, warning and error text on their semantic backgrounds | 6.95 / 6.49 / 7.18 |
| White on primary default / hover / pressed | 2.60 / 3.08 / 3.81 |
| Primary on white / hero blush | 2.60 / 2.24 |
| Neutral border on white | 1.32 |

Primary text treatments, pink eyebrows and filled buttons have existing contrast limitations. A pale border alone is inadequate to identify a control. Shared semantic text, explicit labels, status copy and native states carry meaning. The approved shared palette is preserved. Contrast changes to shared controls require design-system review. No WCAG conformance claim.

## Manual acceptance checklist

Use only separately authorized staging, synthetic accounts, fixture documents and controlled provider responses. Never use real course files or production credentials for these checks. Record viewport, browser, user role, fixture, expected and actual result for each observation. Repeat all four learner steps and Admin states at every width.

| Width | Checks |
| --- | --- |
| 1440 px | [ ] Existing shell and full-width Subjects hero, 280 px desktop minimum, right-anchored official mascot. Centered 760 px upload and 1000 px reading column. Side-by-side Admin limits and metrics when space permits. |
| 1024 px | [ ] Toggle sidebar. Check actual remaining width, breadcrumbs, wrapping actions, hero copy and split-to-stacked Admin transition. |
| 768 px | [ ] Tablet hero, 240 px minimum in the tablet layout. No empty tracks. Check picker, long filename, review, editor and pagination with touch and keyboard. |
| 390 px | [ ] Mobile shell, 180 px hero minimum, topic return, approximately 16 px gutters, stacked primary-first actions and native file picker. Verify modal scroll with keyboard open. |
| 320 px | [ ] No horizontal page scroll or clipped long text. Test a long topic, unbroken filename, enumeration, excerpt, validation error and Admin label. Check 44 px targets, safe areas and modal footer. |

### Upload and generation

- [ ] Confirm Create Flashcard, search, filters, empty state, pagination, topic counts and ancestors still work. Open Import from File in a nested subject. Confirm there is no new destination or quiz configuration.
- [ ] Check disabled entry, direct navigation and direct generation rejection. Verify manual creation and normal review still work. Verify another learner, invalid session, foreign subject, mismatched topic, cross-origin POST and expired draft are denied.
- [ ] Browse, cancel picker, drop, replace, remove, reselect the same file, and drop multiple files. Check Unicode names, extension, size, consent reset and disabled Generate. Inspect traffic for no transmission before Generate.
- [ ] Test text PDF, Word headings, lists and tables, reordered slides and a mixed text/image presentation. Verify page, section, paragraph and slide labels against originals. Check 4,000,000 bytes, one byte over, configured lower limits, pages/slides 100 and 101.
- [ ] Exercise mismatched MIME, corrupt PDF, password protection, scan, empty extraction, unsafe archive, external link, excess inflation and malformed XML. Check clear recovery, no remote retrieval and no sensitive logs.
- [ ] Observe upload, extraction, generation and validation with a slow controlled response. Verify two tabs, repeat clicks and duplicate job IDs do not dispatch parallel work. Cancel at each stage, dismiss the cancel dialog, simulate disconnect and reconnect, and let a dead job time out.
- [ ] Return rate limits with Retry-After, provider unavailability, invalid JSON, fictitious source, unsupported answer, embedded instructions and partial coverage. Check the reported omissions, zero usable cards and all-duplicate outcomes separately.

### Review and save

- [ ] With 21+ drafts, verify 10/10/remainder, full answers, selection totals across all pages, zero selection, initial unchecked potential matches and removal of exact matches. Check Select all and page clamping after removal.
- [ ] Edit a standard answer and enumeration. Validate lengths, blanks and repeated list items. Confirm the original excerpt is unchanged. Test Escape, dirty discard, Keep editing, Remove, cancellation, pagination, breadcrumb, sidebar link, browser Back and refresh warning.
- [ ] Test save while paused or exhausted, double clicks, two tab approvals, a concurrent manual creation, changed ownership, expired session and lost acknowledgement. Confirm exactly one write per approved unique ID. Repeat with a controlled standalone partial failure and retry. Confirm no unselected card was created.
- [ ] Verify completion totals and toast against persisted records. Follow Back to Topic, Import Another and ordinary edit/transfer. Check badge events, dashboard, review eligibility, due status, zero mastery, progress and absence of artificial history.

### Admin, accessibility and operations

- [ ] Check non-admin denial for page, metrics and mutations. Inspect server-configured provider and model, unavailable credentials, invalid limits, hard caps, discard, save, pending, stale revision conflict, failed save, refresh and disable confirmation. Verify audit identity and absence of secrets.
- [ ] Cross learner-local midnight and UTC budget reset separately. Compare attempt, generation, failure, completion, token and reserve counts. Force quota races, metrics failure, stale snapshots, cooldown and exhaustion. Check TTL cleanup and that original bytes never reach permanent storage.
- [ ] With keyboard and screen reader, inspect file selection, focus order, dialog trap and return, announcements, validation, mixed selection, pending actions and pagination focus. Verify normal and reduced motion, observer fallback, delayed and failed mascot readiness, skeleton geometry, scroll ownership and stable scrollbar.
- [ ] Complete all deployment and provider checks in the operator guide before activation. Confirm real platform streaming, request duration, file tracing, memory behavior, cost controls, retention configuration and protected logs.

## Status of the 64 approved requirements

**Isolated** means a named behavior was exercised with local fixtures or test doubles. **Static** means source or contract inspection only. **Manual** means implementation is present and interactive acceptance is still needed. **Blocked** identifies a specific external dependency. None of these statuses implies production verification.

| ID | Requirement | Implementation and evidence |
| --- | --- | --- |
| 01 | Consolidated delivery and coding model | Single delivery. Requested Astra selection unavailable in this session. |
| 02 | Four steps | Static. Upload, Generate, Review, Save in SmartImport and ReviewList. |
| 03 | Topic actions | Manual. Primary Create Flashcard, outline Import from File. |
| 04 | Dedicated owned route | Isolated ownership lookups and static page guard. Live session check pending. |
| 05 | No question type control | Static. Existing card type inferred from validated answers. |
| 06 | No quantity or coverage picker | Static. Server ceilings only. |
| 07 | Disabled feature preserves study | Isolated disabled configuration. Manual creation and study regression pending. |
| 08 | Shell and navigation | Static. WorkspaceFrame, LearnerNavigation and owned ancestry. |
| 09 | Centered upload | Static dimensions. Manual at five widths. |
| 10 | Supported formats and file input | Isolated format checks. Manual picker and drag/drop. |
| 11 | Preview and Generate guard | Isolated validation, static consent guard. Manual replace and remove. |
| 12 | Rules and disclosure | Static. Upload, consent and Document handling disclosure. |
| 13 | Type and structure checks | Isolated signatures, MIME, PDF and Office package fixtures. |
| 14 | Request envelope | Isolated byte boundaries. Actual ingress pending. |
| 15 | Format and text ceilings | Isolated PDF and archive limits. Static remaining bounds. |
| 16 | Evidence | Isolated page, heading, paragraph range, list, table and slide fixtures. |
| 17 | Extraction errors | Isolated corrupt, encrypted, empty and image-only examples. Manual real-file corpus pending. |
| 18 | Parser safeguards | Isolated hostile ZIP/XML and abort tests. Native memory and deployment pending. |
| 19 | Server provider boundary | Isolated injected provider and request contract. |
| 20 | Provider readiness | Public documentation checked. **Blocked for activation** until account access, limits, terms, billing and privacy are verified. |
| 21 | Normalized bounded chunks | Isolated repeated edges, Unicode, Harmony estimate and omitted source ranges. |
| 22 | Focused recall | Static prompt and isolated shape checks. Human pedagogical evaluation pending. |
| 23 | Lists and alternatives | Isolated enumeration mapping. Schema has no separate variants field. |
| 24 | Structured evidence validation | Isolated malformed output, IDs, literal quotes, unsupported answers and schema compatibility. |
| 25 | Exact and potential matches | Isolated cross-batch, library and edited-card logic. |
| 26 | Untrusted instructions | Isolated role separation and control sequence rejection. Adversarial quality assessment pending. |
| 27 | Draft ceiling and omissions | Static hard cap, isolated partial pipeline and warnings. |
| 28 | Real stages | Isolated processing transitions and split stream consumption. Manual network observation pending. |
| 29 | Duplicate and concurrent starts | Isolated lease races and static unique job identity. Multi-instance verification pending. |
| 30 | Cancel and reconnect | Isolated cancellation, worker abort and status reads. Manual disconnect timing pending. |
| 31 | Timeouts and backoff | Isolated aborted provider and 429. Host timing pending. |
| 32 | Reading list and summary | Static summary, evidence and single-column layout. Manual visual check. |
| 33 | Cross-page selection | Isolated selection persistence. Manual mixed checkbox and count. |
| 34 | Ten drafts per page | Isolated paging and edited state, shared pagination component. |
| 35 | Duplicate defaults | Isolated initial selection and exact exclusion. |
| 36 | Editing modal | Isolated immutable source and validation, manual focus and keyboard. |
| 37 | Removal and leave | Static modal and browser history guard. Manual navigation pending. |
| 38 | Empty, duplicates and partial | Isolated partial and duplicate pipeline. Manual outcomes. |
| 39 | Explicit Save | Static selection guard and isolated no-write generation test. |
| 40 | Safe save | Isolated concurrent approval, manual-add race simulation and scoped draft checks. Actual transactions/indexes pending. |
| 41 | Partial recovery | Isolated ambiguous writes, stable IDs, frozen retry payload and outcome counts. |
| 42 | Existing library and mastery | Isolated Mongoose validation, quiz eligibility and mastery using mocked reads. Live analytics pending. |
| 43 | Completion and toasts | Isolated counts, manual completion and failure feedback. |
| 44 | Return actions and refresh | Static revalidation paths, client refresh and activity signals. |
| 45 | Admin authorization and audit | Isolated invalid credentials and audit contract, manual authenticated persistence. |
| 46 | Explicit toggle and save | Isolated disable confirmation enforcement, manual controls. |
| 47 | Default ceilings | Isolated defaults, malformed input and disabled states. |
| 48 | Atomic reservations | Isolated driver-level counter races, reconciliation and conservative unknown usage. Real contention pending. |
| 49 | Separate reset windows | Isolated local day and UTC budget logic. Vendor window behavior pending. |
| 50 | Metrics | Isolated pressure, unavailable and stale states. Database totals require staging. |
| 51 | Read-only provider | Static public config allowlist and isolated secret-field rejection. |
| 52 | Temporary processing and TTL | Isolated cleared buffer and expired draft. Physical cleanup pending. |
| 53 | Pause behavior | Static independent save path and isolated disabled configuration. Manual pause during review. |
| 54 | No fallback or permanent file | Static storage path and isolated single provider dispatch. Host logs and billing pending. |
| 55 | Palette and spacing | Static token reuse and contrast calculations. Manual visual check. |
| 56 | Official hero | Static shared Subjects and Admin heroes. Manual alpha bounds and wrapping. |
| 57 | Five widths | Manual. No rendered overflow claim. |
| 58 | Responsive surfaces | Static wrapping, container split and action stacking. Manual long strings. |
| 59 | Modal and keyboard | Static shared modal and target classes. Manual assistive technology checks. |
| 60 | Status and contrast | Static semantic cues and measured token ratios. Known brand contrast exception remains. |
| 61 | Synchronized skeletons | Isolated skeleton contracts. Manual delayed artwork, scroll and geometry. |
| 62 | Motion | Static shared reveal and 120 ms stagger capped at 240 ms. Manual observer fallback and reduced motion. |
| 63 | Inspection and test scope | Source inspected and isolated checks run. No prohibited execution. Manual plan above. |
| 64 | Deployment and schema inspection | Static repository, schema, dependencies and public limits checked. Hosted validation and account-specific approval outstanding. |
