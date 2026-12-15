# Abii Review Cycle V3 implementation

The approved [Review Cycle V3 reference package](wireframes/learner-v3/review-cycle-v3/README.md) governs this implementation. The crosswalk below uses the package’s [58 approval criteria](wireframes/learner-v3/review-cycle-v3/APPROVAL_CHECKLIST.md). Implementation and static verification are complete. Browser acceptance is pending.

| Criteria | Implementation |
| --- | --- |
| 01–03 | The existing authenticated Review routes use a common full-width workspace, existing navigation, existing destinations and owner-scoped reads. Setup uses an internal 5:7 band. |
| 04–07 | Shared 180/240/280px Review heroes use official artwork and informational copy. Borderless white cards use semantic tokens, Onest, natural wrapping, visible focus and responsive spacing. Controls use native keyboard semantics and 44px targets. Geometry and keyboard behavior still require manual review. |
| 08–10 | Review-specific skeletons share layout rules with loaded content and take known scope, renderer, count or unavailable state when supplied. The shared frame gates initial content on the hero artwork or bounded fallback. Viewport entry uses existing reveals, focus reveal, observer fallback and reduced motion. Staggered collections use the existing 120ms interval and 240ms cap. Normal updates preserve the mounted page. |
| 11–13 | Today’s Practice uses a 30:70 count/content split with timezone-aware unique cards reviewed and answer attempts today. Due, caught-up, empty and unavailable states have distinct actions and labels. Custom Review is primary for caught-up learners. |
| 14–18 | The unified workspace shows the counted Continue Learning tab and the complete due queue in the other tab. It keeps the one-line category strip, expandable topic groups, scheduling reasons and separate warnings and guide. Existing resume and discard operations retain saved answers. Prior standalone Overview analytics have been removed from this surface. |
| 19–24 | Setup presents the full-width filter/scope band, four responsive quiz modes and live summary. It retains both filters, three scopes, dependent selectors, valid URL preselection, actual eligibility and requirement-based mastery. Incomplete, empty, limited, unavailable, pending and failed states use the existing start contract with a duplicate-start guard. |
| 25–28 | Session aligns the progress strip, question canvas and collapsible details with the hero. All five renderers, existing answer controls, validation, grading and saved-answer locks remain in use. Mixed dispatches by the actual item renderer. |
| 29–32 | The answer-first feedback panel retains all three official assets, the 40:60 layout, 144/192px minimum heights, alpha anchoring, long-answer disclosure, hints and reactions. Auto-next preserves 2/3/5 seconds and doubled incorrect-answer delay. The existing Check, Submit, Next and Finish actions retain their pending guards. |
| 33–35 | Session details starts collapsed and displays flat session metrics and upcoming questions. Adaptive, final and error states remain outside. Exit guards pending operations and drafts while saved answers remain resumable. |
| 36–41 | Completion uses the saved score summary and date, a white ECharts donut, three primary metrics and a secondary strip. Three ECharts performance tiles show the sum of actual saved attempts in their reporting category. Enumeration Multiple Choice and Enumeration Identification map to Multiple Choice and Identification. True or False retains its own category. Mixed remains a quiz mode. A category with zero attempts has no accuracy percentage. |
| 42–46 | Select or deselect a performance tile and combine the category with All, Correct or Incorrect. Charts keep overall totals. Review lists all applicable saved attempts newest-first, with original numbers, independent disclosure, actual answers, item results and missing answers. |
| 47–50 | The list owns native scrolling with 480/420/360px maximum heights and shorter viewport bounds. Its heading, controls and count remain outside. Filtering resets only list scroll and reconciles expanded rows. Skeleton and loaded list share the same caps and collapsed-row sizing. |
| 51–52 | The last card uses one Review Again action and three secondary destinations. Restart retains existing configuration, pending and error handling, and saved results. Celebration remains limited to newly completed sessions. |
| 53–55 | Existing authenticated APIs, question generation, scoring, scheduling, mastery, progress, achievements and persistence contracts remain in place. No schema migration. The active guidance and historical implementation log point to the approved V3 reference package. |
| 56–58 | Static checks and isolated tests were run as recorded below. Browser, database, build and deployment execution were excluded. Runtime visual and accessibility acceptance is pending. |

## Validation

- `npm run typecheck` runs the repository’s `tsc --noEmit`.
- Focused ESLint covers all changed or added TypeScript source and regressions using the installed executable.
- The isolated suite passed 43 tests for reporting, eligibility, finish and celebration state, answer feedback, study-day boundaries, skeleton structure and learner style compliance.
- `git diff --check` checks whitespace. Git may emit line-ending normalization notices in this Windows checkout.

```powershell
npm run typecheck
$changed = @(git diff --name-only -- '*.ts' '*.tsx') + @(git ls-files --others --exclude-standard -- '*.ts' '*.tsx')
& .\node_modules\.bin\eslint.cmd @changed
node --conditions=react-server --import ./scripts/register-typescript.mjs --test scripts/review-cycle-v3.test.ts scripts/skeleton-system.test.ts scripts/learner-style-compliance.test.ts scripts/quiz-answer-feedback.test.ts scripts/study-day.test.ts lib/quiz/finish-response.test.mjs lib/quiz/completion-celebration.test.mjs
git diff --check
```

## Manual acceptance pending

- At **1440, 1024, 768, 390 and 320px**, verify outer alignment, Onest and official mascot sizing, natural text wrapping, no page-level horizontal scrolling, skeleton-to-content parity and keyboard focus. Also check a short viewport and reduced motion.
- On Overview, exercise due, caught-up, empty and unavailable states. Check both ends of the mobile filter strip, topic disclosure, separate scheduling warnings, and resume/discard with submitted answers.
- In Setup, verify the 5:7 split and stacked fallback, four/two/one mode grids, topic deep links, live counts and mastery, unavailable options, and retry after a failed start.
- In Session, use all five renderers. Check feedback artwork, long answers, hints, auto-next timing, saved answers, exit and resume, retries, the collapsed details panel, and failed or final save transitions.
- In Completion, confirm chart totals, zero-attempt tiles, combined filters, scroll reset and focus, independent expanded rows, enumeration details, natural scroll chaining, restart recovery and celebration only on first completion.

The approved primary pink treatment retains the design system’s known contrast limitation. No browser-level visual or accessibility conformance is asserted.

## V3.4.3 Setup and Session refinement

The approved V3.4.3 brief governs selection cards, library selectors, Quiz Summary and Session metadata and takes precedence over their older SVG details. The Review Overview and Quiz Completion retain the V3 implementation above.

The earlier discrepancies came from visible inputs embedded in the selection cards, native Subject and Topic selects, a generic two-column summary, a separate flex-growing progress track, and item indices inserted by the Enumeration Multiple Choice renderer. V3.4.3 keeps the radio inputs available to assistive technology, uses an anchored searchable listbox, gives eligible questions their own blush panel, integrates compact progress into the question card, and joins the generated enumeration items for display.

| Checks | Reconciliation |
| --- | --- |
| 01–05 | Filter, Scope and Mode use one accessible radio target per card, standalone pink icons, neutral and blush selection surfaces, stable title geometry and no visual selection badges. |
| 06–09 | Two scope-aware filter rows, three adaptive scope tiles, and four quiz mode cards retain actual counts, disabled explanations and native radio navigation. |
| 10–14 | Subject and Topic use an inset 44px trigger and a floating searchable listbox with loaded names and counts, a selected option, keyboard navigation, an empty state, focus return and viewport-aware placement. Subject changes clear foreign Topics. |
| 15–18 | Fine-pointer lift and icon motion, touch press, color transitions and dropdown movement live inside existing reveal wrappers. Reduced motion retains color and focus feedback. |
| 19–22 | Quiz Summary uses a 23:77 band when space permits, actual mode eligibility, applicable scope labels and requirement-based mastery. The mastery explanation, divided footer, mobile action and preparation and failure states use existing definitions and start handling. |
| 23–26 | Round, question, answered count, percentage, compact progress track, mastery and renderer pill share the answering card. The track is 64–128px by available width. The metadata wraps into logical groups and reflects existing calculations. |
| 27–28 | Enumeration Multiple Choice joins newline-delimited items for display. Original strings, choice indices, grading and numbered Enumeration Identification fields are preserved. Official feedback artwork and geometry remain in place. |
| 29–30 | Setup and Session skeletons mirror their new sections and keep coordinated readiness, keyboard semantics and viewport motion. No Review Overview, Quiz Completion, server contracts, or approved reference assets were changed by this refinement. |

### V3.4.3 static verification

TypeScript and focused ESLint exited successfully. All 43 isolated tests passed. The diff check exited successfully with Windows line-ending normalization notices.

```powershell
npm run typecheck
& .\node_modules\.bin\eslint.cmd components/review/review-setup.tsx components/review/library-select.tsx components/review/setup-choice.tsx components/review/review-setup-state.ts components/review/review-layout.ts components/review/quiz-session.tsx components/review/review-skeletons.tsx lib/quiz/option-display.ts scripts/review-cycle-v343.test.ts scripts/skeleton-system.test.ts
node --conditions=react-server --import ./scripts/register-typescript.mjs --test scripts/review-cycle-v343.test.ts scripts/review-cycle-v3.test.ts scripts/skeleton-system.test.ts scripts/learner-style-compliance.test.ts scripts/quiz-answer-feedback.test.ts lib/quiz/finish-response.test.mjs lib/quiz/distractors.test.mjs
git diff --check
```

### V3.4.3 manual acceptance pending

- At **1440, 1024, 768, 390 and 320px**, confirm Setup’s 5:7 band when it fits, balanced mode and scope cards, full-width mobile Start Review, Setup and Session skeleton parity and no horizontal page overflow.
- Use the native radio keyboard controls and inspect focus, selected and unavailable states. Check pointer hover, touch press and reduced motion.
- Open both searchable selectors above and below their triggers, using long names and the mobile keyboard. Test empty search, arrows, Enter, Escape, Tab, outside click, focus restoration, and a subject change that invalidates the topic. The floating menu uses the browser’s Popover API for top-layer placement.
- Compare the summary against selected filter, scope and mode, including zero and limited eligibility, no due cards, incomplete scope, start failure and retry. Open the mastery explanation.
- Check the Session metadata at all five sizes and after an adaptive retry. Verify five renderers, comma-separated Enumeration Multiple Choice, numbered Enumeration Identification, long feedback, saved selections, auto-next and existing Session details.

Browser behavior and pixel-level parity remain unverified.

## V3.4.4 Airy Editorial and Answer Controls

V3.4.4 is the latest approved specification for Setup selection spacing and the True or False renderer. It takes precedence over their older SVG details. The rest of V3.4.3 still applies.

SC1.1 applied the same compact padding, gaps and icon size to unlike choices. Its skeleton also set separate compact minimum heights. The earlier True or False renderer added selection and grading marks to its existing leading icons and repeated the original question below a generic heading. SC1.2 and the TF3/TQ2 arrangement address those causes in the application.

| Checks | Implementation |
| --- | --- |
| 01–03 | Shared brand surfaces, Onest, navigation and full-width workspace are preserved. Loaded and skeleton selection layouts share responsive spacing, icon size and height targets. |
| 04–07 | Filter uses 80/88/96px minimum-height horizontal rows with scope counts. Scope uses 76px mobile rows and 144/160px vertical tiles where they fit. Mode uses 180/200/220px minimum heights, four/two/one tracks and bottom-aligned eligibility. The mode list and Items descriptions are preserved. |
| 08–10 | Native radio state, focus, unavailable behavior and lettering stability remain. Existing fine-pointer hover and touch compression run inside the viewport reveal wrapper. Motion preferences suppress interaction transforms. |
| 11–12 | D3 local search, dependent selection and viewport placement remain. S3.2 keeps actual eligibility, requirement-based mastery, its disclosure and the start/retry flow. |
| 13–15 | TQ2 puts the original question above the official guidance or graded panel and shows the raw candidate in one neutral panel. Multiline values and punctuation remain intact. Empty legacy candidates use a neutral unavailable message. |
| 16–19 | TF3 gives both segments equal tracks and one leading icon. Selected or pending answers stay pink. Saved correct and incorrect states drive success and error, and feedback states both judgments in text. Older results can use the existing server explanation when the submitted truth value is missing. |
| 20–21 | Integrated progress, clean Enumeration Multiple Choice, numbered Enumeration Identification, five renderers, mixed dispatch, feedback artwork, auto-next, grading, session history and retry behavior are preserved. |
| 22–24 | The Quiz Session skeleton has a True or False candidate and segments only for a known renderer. Neutral loading, readiness and reduced motion remain. Static checks and manual acceptance are recorded below. |

### V3.4.4 static verification

TypeScript and focused ESLint passed. All 49 isolated tests passed. The diff check passed with Git line-ending notices for the Windows working tree.

```powershell
npm run typecheck
& .\node_modules\.bin\eslint.cmd components/review/review-setup.tsx components/review/setup-choice.tsx components/review/review-frame.tsx components/review/review-layout.ts components/review/quiz-session.tsx components/review/quiz-answer-feedback.tsx components/review/review-skeletons.tsx components/ui/page-loading-skeleton.tsx lib/quiz/types.ts lib/quiz/answer-feedback.ts lib/quiz/true-false-presentation.ts scripts/review-cycle-v344.test.ts scripts/quiz-answer-feedback.test.ts
node --conditions=react-server --import ./scripts/register-typescript.mjs --test scripts/review-cycle-v344.test.ts scripts/review-cycle-v343.test.ts scripts/review-cycle-v3.test.ts scripts/skeleton-system.test.ts scripts/learner-style-compliance.test.ts scripts/quiz-answer-feedback.test.ts lib/quiz/finish-response.test.mjs lib/quiz/distractors.test.mjs
git diff --check
```

### V3.4.4 manual acceptance pending

- At **1440, 1024, 768, 390 and 320px**, verify Filter, Scope and Mode spacing, complete labels, the 5:7 and four/two/one layouts, D3 positioning, and live S3.2 counts.
- Check fine-pointer hover, touch press, keyboard focus, native radio navigation and reduced motion. Compare Setup and known/unknown Session skeletons to loaded geometry.
- Try both True and False before grading, then all four correct/incorrect combinations. Test a slow or failed answer request, a resumed graded session, a multiline candidate and an absent legacy candidate.
- In Mixed / Random, verify True or False uses TQ2/TF3 and enumeration options and inputs retain their approved formats. Check feedback artwork, auto-next and collapsed Session details.

White text and icons on the approved pink selected segment retain the brand’s known contrast limitation. Browser behavior, visual parity and accessibility conformance remain unverified.

## V3.4.5 — S4.1 Spacious Editorial Quiz Summary

S4.1 is the latest approved Review Setup summary specification. It supersedes S3.1 and S3.2 summary geometry. The earlier 23:77 grid allocated little space to the count. The 12px section spacing, compact labels, small progress header and icon-only pills kept the summary visually dense even after SC1.2 expanded the independent selection cards.

| Brief sections | Implementation |
| --- | --- |
| 1–5 | The source uses one borderless white card with a 30:70 split after the grid gap when the card interior has 38rem of width. Responsive padding and section gaps use the Review workspace breakpoints shared with SC1.2. |
| 6–7 | The blush panel uses 128/200/240px minimum heights and 40/48/64px tabular counts. It moves above the configuration on narrow workspaces and switches between horizontal and stacked count and mode arrangements. The definition list shows the applicable fields and preserves full Subject and Topic names. |
| 8–9 | Scope Mastery uses the existing rounding, value and progress semantics, with a 24/32px percentage and 6/8px track. Each applicable mode shows its actual completed and total requirements, including Mixed / Random when applicable. Icon styling follows completed requirements. Indicators reflow from four to two to one by the width of the details region. |
| 10–11 | The divided footer wraps guidance and errors and gives the shared Start Review button a 48px minimum height. The footer stacks with a full-width button on narrow workspaces. Eligibility retains the distinction between unresolved and confirmed zero, and scope mastery retains its unresolved and no-requirements messages. Pending, failed-start, retry and page-level fallbacks use the existing handlers. |
| 12–13 | Summary, details and workspace container queries respond to sidebar width. Loaded and loading states share panel, metadata, indicator and footer geometry. Loading uses scope-aware fields and neutral mastery placeholders. |
| 14–16 | The existing readiness and viewport reveal remain in place. Live eligibility is announced immediately. The progress fill transitions over 240ms with reduced-motion support. The shared action keeps focus, disabled and busy states. Configuration controls and quiz contracts remain in their existing implementations. |
| 17–18 | Static checks and the remaining manual acceptance are recorded below. |

### V3.4.5 static verification

- `npm run typecheck` passed.
- Focused ESLint passed for the four application files and two regression test files changed for S4.1.
- All 52 isolated tests passed across Review Cycle, answer feedback, skeleton, learner style, finish-response and distractor coverage. The S4.1 tests check source contracts for shared geometry, conditional fields, actual mastery presentation and the start safeguards.
- `git diff --check` passed with Git line-ending notices for the Windows working tree.

### V3.4.5 manual acceptance pending

| Viewport | Check |
| --- | --- |
| 1440px | Check the 30:70 split, 64px focal count, four indicators when the details region permits, and horizontal footer. Toggle sidebar expansion and compare the loaded layout to its skeleton. |
| 1024px | Check sidebar expansion and collapse, the split or stack as actual workspace width changes, and the two-column indicator layout with long subject and topic names. |
| 768px | Check tablet padding, the 48px count, full-width progress track and the transition between split and stacked layouts. |
| 390px | Check the blush panel before the metadata, horizontal count and mode where they fit, two indicator columns when readable, and a full-width action. |
| 320px | Check stacked count and mode, single-column indicators, complete names, wrapping guidance and errors, and a usable 48px action without page overflow. |

- At all widths, compare loading and loaded layouts for All, Subject and Topic scopes. Confirm unknown applicability loads with neutral placeholders and the unavailable state renders its page-level fallback.
- Change filter, scope, Subject, Topic and mode. Check unresolved, confirmed zero, limited eligibility, no due cards and unavailable eligibility. Confirm that changing filter or mode leaves the same scope mastery intact. Check zero requirements and a mixture of completed and incomplete applicable modes.
- Check keyboard focus, live eligibility, readable mastery counts, and reduced motion. Submit once, try a second activation while pending, then simulate failed start and retry. Check action and error announcements while the selection stays visible.

Browser layout, assistive technology and request interactions require manual acceptance. The approved white button label on primary pink has approximately 2.60:1 contrast at rest. The pink progress fill against its neutral track has approximately 1.97:1 contrast. The progress percentage and mastery completion counts remain available in text.

## V3.5.1 — Smart Answering and Airy Zen Study Mode

QH2.1 groups round, position, answered count, track, mastery and one optional CS1 status above the divider. The renderer label precedes the prompt. KH3 uses the mascot guidance area for instructions. AC2.1 stacks the two preferences until the container reaches 39rem. AF1 keeps a full-width mobile action and a shared desktop width. The skeleton reserves the same header, renderer label, counter for numbered inputs, preferences and action. Unknown renderers retain neutral placeholders.

### Answering and recovery

MC2.1 and EN1.1 submit the displayed option index. TF1.1 sends a Boolean including false. Click, tap, Space, Enter, keys 1–4 for available choices and T/F for judgments use the same explicit selection path. With Auto-submit on, arrows only move focus. With it off, selection remains editable until Check Answer. Global shortcuts skip editable controls, dialogs, handled, modified, composing and repeated keys. Native activation takes priority on focused buttons.

ID2.1 focuses a ready input without scrolling when focus is free and the pointer is fine. EN2.1 counts trimmed nonempty fields. Enter advances to the next field or submits from the last. Either typed renderer allows Submit Answer regardless of preferences. One filled item still suffices. Typing and preference restoration never submit.

Local storage uses `abii-auto-submit` with explicit false opting out. Missing, invalid or unavailable storage defaults to on. The independent `abii-auto-next` setting retains 2, 3 (default) and 5 seconds, doubled after a wrong answer. The countdown requires a confirmed grade and pauses for dialogs. Manual continuation and timers use the same guarded next or finish action.

The persistent action starts disabled until an answer is available, shows Checking… while locked, then Next Question or Finish Round. Retry Answer keeps the original serialized body and locks editing until reconciliation. The existing endpoint returns saved results for duplicate question indices. Only confirmed results update feedback and mastery. Duplicate confirmations suppress new audio and achievement notifications. Session, question index and round guard late responses. Authentication, missing-session and conflict responses also refresh the route. Unsaved retry data is in memory only.

### Server snapshot

The optional quiz question field `learningStatus` is stored at round generation and projected to PublicQuestion. This prevents a saved answer from changing its own pre-answer label on resume. No migration or answer-key fields are required. The snapshot describes the round at creation, so a schedule becoming due while the round stays open is reflected on a later snapshot.

Start batches owner-scoped latest schedules, reuses them for due filtering and reads selected-mode streaks for reviewed cards outside the due window. Adaptive rounds reuse session mastery and priorMistakeState by origin. A last-round mistake takes priority, followed by confirmed absence (New Card), due wrong (Needs Practice), due correct (Scheduled Review), then Mastered at MASTERY_STREAK or Learning below it. Missing retry history, invalid schedules and unavailable evidence omit the pill. Due-only starts still require a successful schedule read. Legacy questions can show a confirmed previous-round mistake without a snapshot. No client status lookup or grading change is required.

### Acceptance matrix

All rows are implemented. Evidence is limited to source inspection, type checking and isolated checks. Each final column is pending.

| Requirements | Implementation and isolated evidence | Manual verification |
| --- | --- | --- |
| 01–06 | Zen workspace, spacing, palette, mascots, controls and responsive classes retained | Visual layout, wrapping and contrast |
| 07–09 | Standard choice, Boolean and list index payloads tested | Explicit activation and request count |
| 10–12 | Typed Enter, field navigation and absence of inactivity submission inspected | IME, touch keyboard and focus |
| 13–15 | Manual selection, persistent action, hint and continuation branches checked | Hit targets and label transitions |
| 16–18 | Five statuses, history, zero streak and unknown fixtures tested | Owner-scoped records |
| 19–22 | Single pill, retry precedence, separate mastery dots and stored snapshot checked | Save, resume and later rounds |
| 23–25 | Separate storage, delay choices, doubled timing and false restoration checked | All preference combinations and blocked storage |
| 26–28 | Key guards, focus-only arrows and readiness logic checked | Keyboard and assistive technology |
| 29–31 | Synchronous lock, server grade guard and disabled controls checked | Rapid mixed input under latency |
| 32–34 | Retained body, duplicate handling, stale response and timer guards checked | Lost response, expired session and timer race |
| 35–37 | Sound gates, finish, priority, feedback and partial payload tests | Durable history, achievements and grading |
| 38–40 | Renderer placeholders, shared geometry, motion classes and scoped diff inspected | Loading transition and reduced motion |

### Manual acceptance pending

Repeat at 1440, 1024, 768, 390 and 320px with synthetic sessions. Inspect loading and loaded states for wrapping, scroll ownership, focus visibility, readable status, mascot, long content, controls and stable footer placement. Repeat with reduced motion and a screen reader.

1. MC2.1 — Navigate with arrows, activate with 1–4 and try a missing option. Repeat with Auto-submit off, change choices and use Check Answer.
2. TF1.1 — Try T and F and both segments. Confirm the proposed answer remains neutral until grading and both judgments appear afterward.
3. ID2.1 — Check focus after readiness, empty input, IME and held Enter. Pause typing, then submit with Enter and with the button.
4. EN1.1 — Select long wrapped lists and verify the submitted index and saved feedback.
5. EN2.1 — Check the counter with whitespace, Tab, Shift+Tab, intermediate Enter and a partial final submission. Filling every field alone must do nothing.
6. Cross-check both settings on/on, on/off, off/on and off/off. Reload, block storage, open a dialog, use Show Hint, race manual continuation against each delay and test the final round. Simulate latency, lost replies and expired sessions. Verify one durable answer, no duplicate effects, unchanged status after grading and refreshed status on adaptive retry.

Static validation used TypeScript, focused ESLint, git diff checks and 53 isolated tests across Review Cycle V3 through V3.5.1, feedback, reactions, round priority, resume, finish responses and audio. Browser, live API, database, build and deployment checks were excluded. Existing brand contrast limitations above remain.
