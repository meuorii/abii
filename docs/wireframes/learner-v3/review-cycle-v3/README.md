# Abii Review Cycle V3 — Final Editorial Workspace

**Status:** User-approved design directions; reference package only. Implementation approval is separate. This package supersedes the earlier Review Cycle layout proposals (QS4.1, C1.1, C1.2 and QR2.1). It does not change the application or replace unrelated Subjects/Dashboard references.

## Open the references

Extract the ZIP at the repository root so that the package lands in `docs/wireframes/learner-v3/review-cycle-v3/`. Open `index.html` directly from disk. Select a page and viewport width; click a thumbnail to open the full SVG. `manifest.json` inventories every reference by page, representative viewport, category, state, internal renderer and feedback. The SVGs are static, not functional UI. Scroll windows are depicted using clipped SVG groups and illustrative scrollbar thumbs. `queue-scroll-end` and `scroll-end` depict the opposite end of each scrolling collection. No server is required.

## Final composition

| Page | Approved design | Composition |
|---|---|---|
| Review Overview | P3.1 + Q2.1 | Hero, full-width Soft Blush Split practice, full-width minimal tabbed queue |
| Review Setup | S3.1 | Hero, 5:7 filter/scope at comfortable widths, full-width modes and summary |
| Quiz Session | QS4.2 | Hero, full-width progress strip, full-width question canvas and collapsible session details |
| Quiz Completion | C1.3 | R4.1 + T4.1 + QR2.2 Option B + N1.1; every outer section full-width |

All outer sections use the existing learner workspace and share the same left/right boundaries except the explicitly approved setup 5:7 band. No centered 880px cap, persistent quiz sidebar, new sticky footer, or arbitrary nested workspace width. Preserve shared shell, breadcrumb, routes, accessibility, and theme tokens. Representative viewport widths: 1440, 1024, 768, 390, 320 CSS px. Reference shell is simplified; actual shell widths and container breakpoints should be derived from live source, not hardcoded from drawings. Desktop/tablet/mobile target card padding/radius/gaps: 24/20/16px. Shared hero minimum heights: 280/240/180px. Text and official mascot only. Natural wrapping and height expansion take precedence over fixed reference heights.

## Design system

| Token | Value |
|---|---|
| Canvas / outer frame | #FFF9FC / #FFF4F8 |
| Secondary surface / hero | #FFE8EF |
| Card | #FFFFFF |
| Primary / hover / pressed | #F8769C / #EC658D / #D9547D |
| Foreground / muted / divider | #30262B / #6F5964 / #E8DDE1 |
| Success base / background / text | #69CFA5 / #EAF8F0 / #245E45 |
| Warning base / background / text | #F2C66A / #FFF7E5 / #775315 |
| Error base / background / text | #F07875 / #FFF0EF / #8A3535 |

Production uses Onest. SVGs use the installed Lato fallback for portable previews; do not ship the fallback font or change application typography. Borderless outer cards, no decorative outer strokes or default elevation; preserve internal semantic dividers and distinct focus indicators. Soft warm hover shadow on actionable tiles only, calm surface feedback on list rows, soft press compression. Primary white text follows the previously approved brand preference; contrast remains a known limitation and is not a WCAG conformance claim. Maintain existing semantic text and keyboard affordances, 44px minimum interactive targets (48px primary desktop actions where applicable).

## P3.1 + Q2.1 — Overview

- White outer practice card, roughly 30:70 blush count/editorial split; stack on narrow workspaces. No additional mascot. Large dark actual due count, reviewed today and answer attempts today, Start Due Review and Custom Review. Caught-up state promotes Custom Review as sole primary action; empty library routes to My Subjects; unavailable data uses an unavailable marker and retry, not fabricated zero. Retain accurate scheduling and existing routes.
- Queue and Continue Learning as underline tabs within a single white card; actual unfinished count. Typography-only subject/topic accordion rows, due count and chevron. Preserve real grouped subject/topic identities including cards without a topic, complete expanded question lists and reason text. New, Scheduled Review and Needs Practice filter counts derive from actual eligible collection; unclassified due cards remain in All and existing warnings remain visible. Scheduled correct interval 24h and incorrect 10-minute interval reflect the existing source; do not change policy. Preserve scheduling guide.
- All, New, Scheduled Review, Needs Practice with complete labels, counts, no wrapping/truncation/shrinking. Desktop equal-width when comfortable, mobile native single-line horizontal scrolling (8px gap, 44px controls). Only strip overflows, never the page. Selected/focused controls scroll into view when needed. No extra arrow buttons in production.
- Continue Learning retains saved session progress, Resume Quiz, Discard confirmation, pending/error/empty states, and existing request/route behavior. No standalone statistic cards, progress donut or duplicate subject lists in Overview; preserve study access through Custom Review and other existing routes.

## S3.1 — Setup

- Filter + Scope 5:7 only where content fits; tablet/mobile stack when needed. Review Filter: All available cards / Due Review. Scope: All Subjects and Topics, Specific Subject, Specific Topic. Preserve initial URL preselection, dependent subject/topic selectors, actual scope card counts and eligibility. Four mode cards: Multiple Choice, Identification, True or False, Mixed / Random. Four across wide desktop, adaptive two or one elsewhere. The reference uses one column at narrow mobile. These are fully visible configuration controls, not a scroll strip. Preserve existing per-mode eligibility reasons and disabled Start Review conditions. Selected unavailable mode stays explicit; no silent substitution.
- Full-width Quiz Summary with blush eligible count and selected filter/scope/mode; actual requirement-based Scope Mastery and applicable mode indicators. Right-aligned Start Review, stacked full-width on mobile. Unknown counts use unavailable marker; zero only if confirmed. Preserve loading, empty library/no subjects, network error, starting, failed start, and actual API request lifecycle. No question limit or new mode. Existing mastery policy including applicable Mixed / Random requirements remains authoritative. Sample mastery values are schematic, not a new mastery algorithm.

## QS4.2 — Full-width Zen Study Mode

- Existing full-width hero, progress strip, main card and Session details with equal outer boundaries. Preserve breadcrumb, Exit Quiz confirmation, all submitted answers, resume behavior. No new Previous Question action. Current renderer, question heading and mastery indicator above approved feedback, then actual answer controls. All answer options in single vertical column; no clipping of long answers. Native form semantics, keyboard navigation, selected, disabled, saved and graded states remain. Mixed / Random dispatches to the actual renderer.
- Internal renderer matrix: `multiple-choice`, `identification`, `true-false`, `enumeration-multiple-choice`, `enumeration-identification`. Enumeration options use inline numbered items and natural wrapping; enumeration identification uses individually numbered recessed inputs and existing completion count. True/False stays one horizontal segmented row. Identification uses recessed input. Keep actual server response, item-level outcomes and answer disclosure for long feedback; no new client grading.
- Feedback is placed above controls, 40:60 artwork/text, desktop minimum 192px, mobile 144px, content-driven expansion. Base success/error colors and guidance blush; no decorative background, gradients or left corner bar. Use actual official poses and visible-alpha bottom anchoring; maintain existing feedback long-answer disclosure and reaction indicator. Keep hint only when actually supplied, existing hint open/close, Auto-next with 2/3/5 seconds, wrong-answer delay twice selected delay, countdown cancellation and saved preference behavior. Check Answer for option/True-False, Submit Answer for typed modes, Next Question and Finish Round; no duplicate request while saving/finishing. Essential error, final-question and adaptive notices outside collapsed details.
- Session details collapsed by default. Full-width disclosure, flat This Session metrics and existing Next Up / pending mastery / final question / ready-to-finish content. Keep actual round denominator, card mastery, retry notices and warm congratulations. Server confirms next round or completion. Existing progress and mastery definitions remain unchanged. Normal, retry, pending mastery, finish, saving, failure and exit states have separate static references.

## C1.3 — Completion

- R4.1 Editorial Scorecard: white accuracy donut, three primary flat metrics (correct attempts, incorrect attempts, cards mastered), lower neutral strip (first try correct, relevant cards, retry rounds). Retain actual completed date/time when available, saved result, existing ECharts donut and accessible text. Accuracy unavailable if no attempts; never fabricate zero. Counts distinguish unique cards from attempts.
- T4.1 Horizontal Performance Trio: exactly three reporting tiles, equal columns at comfortable widths, stacked vertically on mobile. Each tile contains category, accuracy, total attempts, 100% horizontal stacked bar, correct/incorrect counts. No separate duplicate filter controls. Directly selectable tiles toggle Question Review category only; selection is blush + check (accessible pressed state). Neutral unattempted tile stays present, displays unavailable accuracy and 'Not attempted', never fake 0%. Retain Apache ECharts for stacked performance and donut, chart tokens, tooltips/accessible labels, reduced motion, existing chart lifecycle. The SVG ring and bars are only static chart references.
- Map `multiple-choice` and `enumeration-multiple-choice` to Multiple Choice; map `identification` and `enumeration-identification` to Identification; map `true-false` to True or False. Mixed / Random is a mode, not a reporting category. Map each saved attempt once, including retries. Sum correct and total before computing proportions; do not average per-renderer percentages. Use same mapping in Question Review filtering; preserve underlying renderer, original question identity and item-level data. Example MC 15/18, ID 12/14, TF 7/8 -> 34/40 = 85%. Bar proportions use exact ratios; rounded labels only. No schema/API/migration changes.
- QR2.2 Option B: header, counted All/Correct/Incorrect controls, selected type/clear filter, and footer outside scroll region. All matching saved attempts available; remove five-recent cap and View All Questions/Show Recent toggle. Independent expandable question rows (collapsed initially, multiple may remain open); original saved attempt numbering and existing newest-first ordering. Open answer panel only when expanded. Preserve actual submitted answer, correct answer, semantic status, item-level details including missing/unmatched items, long content wrapping. 50:50 expanded answers when comfortable, stacked on mobile. Use native `overflow-y:auto` with adaptive maximum list height 480/420/360px desktop/tablet/mobile, further bounded by viewport height on short screens (illustrative caps: 65/60/55vh). Small/empty collections natural height, no forced blank space. Thin pink scrollbar on desktop where supported; native touch scroll, no scroll trapping; page resumes at boundary. Stable gutter when supported; never horizontally scroll whole page. Filter change resets only list scroll position and reconciles expanded IDs. Counts correspond to the applicable selected type. All filters intersect; empty result clear-filter affordance. Do not change score charts on filtering review. No new data requests.
- N1.1 Pure Action Footer: title/message + one right-aligned Review Again, horizontal 3 secondary links (View Progress, Study This Subject/Browse Subjects, Back to Review); stacked on mobile. Retain exact existing destinations, handlers, busy/failure and retry. Preserve completed results on retry failure. Celebration only on newly completed sessions, not reopening saved result. Retain saved-results-not-ready recovery.

## Loading and motion

All four pages have five responsive skeletons and known renderer/conditional state variants. Match real section geometry, tokens, widths, padding, and conditional controls. Skeletons must be inert and not present invented values. Unknown quiz renderer uses neutral answer region; known renderer placeholders use real type geometry. QR skeleton uses collapsed rows, same scroll cap, known count where available, neutral fallback otherwise. Exact production parity requires using shared layout components rather than separately estimating dimensions. Synchronize initial hero/content readiness and preserve scrollbar stability, strict viewport entry, 120ms stagger capped at 240ms, observer fallback, focus reveal, reduced motion. Do not replay whole-page entrance on answer, filter, tab, accordion, timer, or normal data update. Maintain current quiz-specific motion and accessibility.

## Official artwork reference contract

Source snapshot `Pasted text(20261207-114531).txt` names the following paths but omits large PNG bytes. The labeled rectangles in SVGs indicate intended placement only. Do not regenerate, trace, recolor or substitute the mascot. Use the actual project assets on implementation.

- Hero: `public/dashboard-hero/review.png` (all shared Review Cycle heroes).
- Guidance: `public/mascot/answer-feedback/guidance.png` (Little Thinker), bounds [92,99,971,1402].
- Correct: `public/mascot/answer-feedback/correct.png` (Little Victory Cheer), bounds [80,96,998,1402].
- Wrong: `public/mascot/answer-feedback/wrong.png` (Gentle Try Again), bounds [102,102,1006,1402].
- Feedback source dimensions 1122×1402; visible-alpha threshold 16; visible height target 178px desktop / 132px mobile, retain existing safe-width math. Existing pose identity, three digits per visible paw, half-body, transparency. Existing empty and complete mascot assets remain in their applicable states (`public/mascot/empty.png`, `public/mascot/complete.png`).

## Source grounding and implementation limits

Read latest working tree before any implementation; the inspected attached source is a snapshot, not current runtime. Relevant source: `components/review/review-overview.tsx`, `due-review-queue.tsx`, `active-sessions.tsx`, `review-setup.tsx`, `quiz-session.tsx`, `quiz-answer-feedback.tsx`, `quiz-completion.tsx`, `quiz-completion-confetti.tsx`, `quiz-reaction-indicator.tsx`, current route/loading files, quiz types, shared chart utilities and shared learner motion/hero components. Snapshot locations: active sessions ~18308, queue ~18389, feedback ~18529, completion ~18763 (typeNames ~18789; results grouping/filtering ~18833 onward), session ~18971, setup ~19787. Current `groupQuestionResults` groups exact renderer types; completion should aggregate categories locally or via compatible helper, without altering unrelated analytics. Keep backend authorization, session ownership, contracts and stored grading intact. Follow current AGENTS.md and design system docs.

The files are static illustrative references, not pixel-perfect production screenshots or runnable UI. Sample counts/questions/strings are fixtures, not live data; gallery previews may differ from actual Onest layout. Static SVGs depict scrolling and selected states but do not implement interaction. Some expanded states depict the top of a longer answer panel; use natural wrapping and scrolling in production. Actual breakpoints, color contrast, request lifecycle and interactive accessibility require later implementation/manual verification. No application implementation, Playwright, browser automation, servers, database execution, production build or deployment performed.
