# Abii V2 browser testing

Run `npm run test:style-compliance` for the reusable learner source styling check. It reports file and line for hardcoded utility colors, legacy aliases, static inline presentation, learner CSS Modules, and prohibited global component selectors; it also verifies detection with an invalid synthetic snippet.

## Phase 01 Playwright Test

The reusable Chromium runner uses `@playwright/test` and the existing `playwright` browser library, both pinned to 1.65.0. Install the dependency with `npm install`; install Chromium with `npx playwright install chromium`.

| Command | Purpose |
| --- | --- |
| `npm run test:e2e` | Run every test in `tests/e2e/`. |
| `npm run test:e2e:phase1` | Run tests tagged `@phase1`. |
| `npm run test:e2e:ui` | Open Playwright UI mode. |
| `npm run test:e2e:headed` | Run Chromium with a visible browser. |
| `npm run test:e2e:report` | Open the last HTML report. |

Configuration is in `playwright.config.ts`: one Chromium worker, zero retries, headless by default, explicit timeouts, screenshots on failure, and trace/video retention on failure. The owned test server does not reuse a running development server.

## Fixture isolation

`tests/e2e/fixtures/server.mjs` starts a loopback-bound `MongoMemoryServer`, asserts its host and dedicated database name before seeding synthetic learner and study data, signs a short-lived test-only learner session, and launches its own Next.js process. `playwright.config.ts` and the server share `ABII_PLAYWRIGHT_PORT` (default `4174`) for the browser base URL and readiness check. Check the requested loopback port before starting Playwright; set `ABII_PLAYWRIGHT_PORT` to an available alternative if needed. The test server overrides the database URI, authentication secret, Admin UI flag, email provider keys, Cloudinary keys, scheduler secrets, and delivery settings. Admin routes stay disabled in this fixture. The cookie and fixture IDs are written under ignored `.playwright/fixture.json` and regenerated on every run.

For example, to use a free alternative port in PowerShell: `$env:ABII_PLAYWRIGHT_PORT = '4175'; npx playwright test tests/e2e/design-system.spec.ts; Remove-Item Env:ABII_PLAYWRIGHT_PORT`.

The browser tests never connect to `.env.local` databases, use real learner or Admin accounts, send notification/email deliveries, or reuse an arbitrary server. Do not add authentication bypasses to application code. Use the existing isolated Admin browser suite for Admin session, route, and theme checks.

## Phase coverage

Phase 04 refinement validation (2026-11-29): `npx playwright test tests/e2e/review-quiz-phase04.spec.ts` passed **1/1** against the isolated synthetic fixture. It verifies populated/empty queue states, categories, future-card exclusion, filtering and grouping, scoped Due Review navigation, native radio colors and keyboard operation, 320/390/768/1440px behavior, adaptive-card geometry and numbering, final-question/Ready to Finish/Next Round states, and the authoritative retry transition. Representative queue, radio, upcoming, ready, and next-round screenshots are in `docs/ABII_V2/evidence/phase04-*` and were inspected. `npm run test:topics` passed **45/45**. `npm run typecheck`, targeted ESLint, `npm run test:style-compliance` (**2/2**), `npm run test:skeleton` (**18/18**), and `git diff --check` passed. `npm run build` passed, generating all 44 static pages and reporting the three pre-existing warnings listed in the implementation log. The separate `npm run test:quiz-browser` still fails at Dashboard’s “Start Due Review” link: its expected `/review/setup?reviewFilter=due` href remains present, but no setup request or navigation occurs. This run used its isolated synthetic database; no real learner data was used. Manual visual approval on localhost remains pending.

Phase 04 question/feedback/mastery refinement validation (2026-11-29): `node --conditions=react-server --import ./scripts/register-typescript.mjs --test scripts/quiz-answer-feedback.test.ts` passed **2/2**, covering correct/incorrect True or False truth values, saved flashcard answer separation, all supported answer representations, and preservation of ordinary comma-containing answers. The focused tagged Playwright test checks that feedback remains hidden before grading and that compact/shared-large/Subjects mastery indicators render as 28/36/32px circles. `npm run typecheck`, targeted ESLint, and `npm run test:style-compliance` (**2/2**) passed. The focused E2E uses the isolated synthetic fixture; no new evidence screenshots were added and no production build was repeated for this refinement. The separate `npm run test:quiz-browser` Dashboard “Start Due Review” navigation failure remains unresolved. Manual localhost visual approval remains pending.

Each V2 phase should add focused E2E checks for changed routes and shared components, actual computed styles when visual tokens change, responsive behavior at relevant breakpoints, accessible names and interactions, theme isolation, and any affected animation or modal behavior. Keep the independent route/viewport cases separately reportable. Observe normal motion and reduced motion separately. Never turn off animations or change the protected `components/motion/` implementation to satisfy an assertion.

Current Phase 01 specs cover computed learner surfaces and button states, destructive modal styling and focus restoration, hero typography roles, long subject/topic title wrapping, the Progress 768px reveal, normal/reduced motion visibility, responsive widths from 320px through 2560px, public/auth/learner scope isolation, and the notification dropdown.

Phase 02 adds `npx playwright test tests/e2e/dashboard-v2.spec.ts` for populated and new-learner Dashboard states, 320/390/768/1024/1440/1920px overflow and layout checks, review route intent, and representative learner modal footer, pink confirmation, and Escape behavior. The existing memory fixture seeds a separate empty learner for genuine zero-data coverage. Focused badge persistence, badge route, due-review, and skeleton regression results are recorded in the implementation log.

Phase 03 adds `npx playwright test tests/e2e/subjects-v2.spec.ts`. It covers all five Subjects routes at desktop and mobile sizes, independent route statistics, owner/subject scope, all four Subject Details tabs, moving a subject between unfiled and folder collections, topic discoverability through expansion/search/sorting/tab changes, zero-card topics, review destinations, Standard and Enumeration editor layouts, locked Topic Detail context, subject-level topic selection, visible modal button labels, protected deletion confirmation, and narrow/tablet toolbar overflow. Screenshots use only the isolated synthetic fixture and are saved under `docs/ABII_V2/evidence/phase03-`.

## Phase 05 Progress and Badges

Run `npx playwright test tests/e2e/progress-badges-phase05.spec.ts` against the existing root Playwright configuration and isolated in-memory MongoDB fixture. The spec covers the populated learner at 1440px, 390px, and 320px, including five-card equality, paired desktop panel geometry, live chart resize and 7/30/90-day controls, topic subject filtering, badge counts/filters, locked and unlocked details, featured selection draft/cancel/save, and independent Progress versus Dashboard selection. Its new-learner test covers true zero data and the retained 90-day zero-activity chart. It captures synthetic evidence under `docs/ABII_V2/evidence/phase05-*`.

The final populated route test passed after the responsive/topic-filter and showcase persistence checks were included. The Progress save regression also confirms a saved two-badge selection remains rendered as two cards after client rerenders. The separate empty-learner test passed. Focused data regressions passed **12/12**; the authenticated Badges route regression also passed **1/1** with `node --test scripts/badges-route.test.mjs`:

```text
node --conditions=react-server --import ./scripts/register-typescript.mjs --test --test-concurrency=1 scripts/progress-analytics.test.ts scripts/mastery.test.ts scripts/badge-page.test.ts scripts/badge-evaluator.test.ts scripts/badge-reconciliation.test.ts scripts/achievements-persistence.test.ts scripts/badges.test.ts
```

`npm run typecheck`, targeted ESLint, `npm run test:style-compliance` (**2/2**), `npm run test:skeleton` (**18/18**), and `git diff --check` passed. The standard `npm run build` succeeded after retrying with workspace permission for `.next` output; it generated all 44 static pages and reported three pre-existing warnings documented in the implementation log. Phase 05 still awaits owner visual review on localhost.

Phase 04 status reconciliation: the owner approved its localhost visuals. The one-time `npm run test:quiz-browser` rerun verified actual navigation from Dashboard into Review Setup and the due-review selection. It then failed later in the Reduced Motion Subject setup case because Start Review remained disabled. This automated verification item remains open; the same script was not repeatedly rerun.

### Final Phase 05 stat-card refinement (2026-11-29)

The focused learner checks for Dashboard, Subjects, Review/Quiz, and Progress/Badges verify shared statistic-card usage, desktop card geometry and primary baselines, responsive layouts, and rarity-card equal sizing. They run with the root Playwright config and isolated synthetic fixture:

```text
npx playwright test tests/e2e/dashboard-v2.spec.ts tests/e2e/subjects-v2.spec.ts tests/e2e/review-quiz-phase04.spec.ts tests/e2e/progress-badges-phase05.spec.ts --grep "@phase2 dashboard uses|@phase3 all five Subjects routes|@phase4 Review, Setup|@phase5 progress analytics"
```

Dashboard, Review/Quiz, and Progress/Badges passed in the focused run. Subjects initially caught its topic-folder skeleton during first-load compilation; its route assertion now waits for the rendered folder row (up to 20 seconds) and the complete Subjects case passed on rerun. Reviewed screenshots include desktop Rarity Collection and Progress plus desktop/mobile Topic Detail card alignment in `docs/ABII_V2/evidence/`. Final typecheck, changed-file ESLint, style compliance (**2/2**), skeleton suite (**19/19**), and whitespace checks passed. The final production build result is recorded in the implementation log.

### Phase 06 Settings & Profile (2026-11-29)

The new focused check runs with the root Playwright configuration and isolated synthetic fixtures:

```text
npx playwright test tests/e2e/settings-profile-phase06.spec.ts
```

It passed **2/2**. Settings and Profile were checked at 320, 390, 768, 1024, and 1440px for horizontal overflow; desktop card geometry, preference and notification persistence, sound controls, export, data confirmation cancellation, profile name synchronization, photo crop/save/remove, deletion guards, modal focus, and browser console/page errors were also covered. Evidence is saved as `phase06-settings-{1440,390}.png`, `phase06-profile-{1440,390}.png`, `phase06-photo-editor-{desktop,mobile}.png`, and `phase06-delete-account-confirmation.png` under `docs/ABII_V2/evidence/`.

Typecheck, targeted ESLint, style compliance (**2/2**), skeleton (**19/19**), profile crop (**4/4**), profile/settings source checks (**17/17**), sound (**12/12**), and notifications (**3/3**) passed. The existing `npm run test:profile-browser` was attempted but stopped before account workflows at its stale check for `abii-enter-art` on the outer `.abii-page-hero__mascot`; the shared hero places that class on its inner `.abii-page-hero__mascot-motion`, unchanged by Phase 06. The single final `npm run build` passed and generated all 44 static pages, with the three known warnings documented in the implementation log. The owner has explicitly approved Phase 06 visually; Phase 06 is Complete. Keep the legacy selector issue for Phase 08.

### Phase 07 Notification Center & Shared Feedback (2026-11-29)

The focused check uses the root Playwright config and isolated loopback fixture:

```text
npx playwright test tests/e2e/notifications-phase07.spec.ts
```

The original Phase 07 browser suite passed **1/1** at 320, 390, 768, 1024, and 1440px. It covered the official global hero, 9:3 desktop composition and mobile section order, six filters, Progress using `type=weekly_progress`, ten notification types, unread count, row behavior and read synchronization, header dropdown/mobile sheet, preferences anchor, and empty/error states. The final refinement updated that same spec to verify the six-item cursor page design described below; historical Phase 07 screenshots remain available under their original names.

The original reviewed screenshots are `phase07-notifications-1440.png`, `phase07-notifications-390.png`, `phase07-notification-dropdown-desktop.png`, `phase07-notification-sheet-mobile.png`, and `phase07-notifications-empty.png` under `docs/ABII_V2/evidence/`.

### Phase 07 final pagination refinement

Run the same isolated root Playwright spec, `npx playwright test tests/e2e/notifications-phase07.spec.ts`, against the synthetic loopback fixture. The final checks passed **1/1** and assert six-item `limit` requests, first-page disabled Previous, exact-six Achievements, multi-page All navigation with row replacement and server cursor history, failed Next retaining the confirmed page and succeeding through retry, a four-item final Progress page with Next disabled, aligned 9:3 inbox/sidebar boundaries, equal desktop guide rows and aligned icon/text columns, unread-page mutation reset, and responsive no-overflow behavior. Desktop, mobile, and partial last-page evidence is captured as `phase07-pagination-desktop.png`, `phase07-pagination-mobile.png`, and `phase07-pagination-last-page.png`. Six is specific to Notifications; reusable `LearnerPagination` accepts the page state and callbacks and does not query a data source or fabricate totals.

The existing `npm run test:notifications` passed **3/3** across persistence and route checks. `npm run test:notifications-ui` passed **3/3** across presentation helpers and the existing browser flow. `npm run test:skeleton` passed **20/20**; `npm run test:style-compliance` passed **2/2**; typecheck and changed-file ESLint passed. The single final `npm run build` succeeded with **44** generated static pages after a Windows `.next` directory EPERM required one workspace-permission retry; it emitted only three existing warnings. Tests ran only against loopback in-memory MongoDB and synthetic learners; no `.env.local` database or real account was used.

## Artifacts

- Failure screenshots, traces, videos, and HTML reports: `test-results/` and `playwright-report/` (ignored by Git).
- Stable visual evidence: `docs/ABII_V2/evidence/`.
- The implementation log contains the verified evidence index and validation results.

Keep saved screenshots synthetic and free of real user information. Capture normal animation behavior after content is ready; tests should not set `animations: "disabled"` for new visual evidence.

## Known limits

- Chromium is the only configured browser for Phase 01.
- The fixture uses a synthetic learner. Existing Admin test infrastructure runs separately because it must verify the real MFA flow against an isolated replica set.
- The focused Admin Settings check passed at 390px and 1440px. The legacy Admin Overview pixel assertion expects chart canvases although the Overview render has no canvas when chart data is empty or unavailable; seed positive synthetic chart data or assert the empty state before relying on that specific check.
- The approved white-on-`#F8769C` primary action text does not meet WCAG AA contrast for normal-sized text; do not claim conformance.

The final hero refinement adds real rendered hero surface, control/icon absence, mascot bounds, and equivalent default-height coverage at 320, 390, 768, 1024, and 1440px. Fresh refinement screenshots use the `refined-` filename prefix. The Phase 01 browser suite passed 56/56; see the implementation log for the full validation record and the latest Admin-suite pagination timeout.

## Phase 08A focused validation record

The Phase 08A focused regression is `npx playwright test tests/e2e/phase08a-refinements.spec.ts`; it passed **1/1** using the root configuration and opt-in isolated synthetic fixture. It checks Dashboard subject rows; 3-folder, 6-subject, 3-topic and 6-flashcard pagination; folder-specific topic page state; due-review category counts, scheduling disclosure, and Continue Learning; and responsive overflow/layout at 320, 390, 768, and 1440px. Reviewed screenshots are `phase08a-dashboard-subject-list-1440.png`, `phase08a-subject-collections-1440.png`, `phase08a-subject-folder-pagination-1440.png`, `phase08a-topic-folder-pagination-1440.png`, `phase08a-flashcard-studio-{1440,390}.png`, `phase08a-subject-flashcards-1440.png`, and `phase08a-due-review-queue-{1440,390}.png` under `docs/ABII_V2/evidence/`.

Validation passed: `npm run typecheck`; targeted ESLint (zero errors, existing app-shell `<img>` warning); style compliance (**2/2**); skeleton regression (**20/20**); `npm run test:topics`; notification tests (**3/3**); and the Phase 08A Playwright spec (**1/1**). The one final standard `npm run build` generated all **44** static pages; its terminal session closed before the final output was captured, so warning details were unavailable. `git diff --check` passed. Screenshots and browser checks use synthetic fixture learners and loopback in-memory data. Manual owner review remains pending. Preserve the existing Phase 04 and Phase 06 regression notes; Phase 08B is in progress and no global release-readiness claim is made.

## Phase 08B focused validation record

`npx playwright test tests/e2e/phase08b-refinements.spec.ts` passed **2/2** with the root configuration and opt-in synthetic fixtures. It checks the shared C.1 list, detail-modal answer completeness, 320/390/1440px Topic Detail, 390/768/1024/1440px Subject Detail, Progress 7/30/90-day filters, and authenticated-main scroll ownership. Progress interior/boundary scrolling and route-history reset passed; no outer-document scroll was observed. The intermittent reported issue was not reproduced, and no shell-level correction was made. Browser widths were checked for horizontal overflow. Actual screenshots are `phase08b-topic-flashcard-studio-{1440,390}.png`, `phase08b-subject-flashcards-{1440,390}.png`, `phase08b-enumeration-wrapping-320.png`, and `phase08b-progress-completed-sessions-{1440,390}.png`. Separate loading-state and Progress empty-state captures were not generated. The approved pink answer text on a blush panel remains below WCAG AA for normal-sized text.

`npm run test:progress-analytics` passed **2/2** using MongoMemoryServer. It covers TTL-independent event analytics, deduplication, owner scoping, legacy score compatibility, idempotent recovery, and a delayed completion from a pre-erasure session. The final `npm run test:topics` passed **45/45**, including a guard that excludes delayed pre-erasure completions from badge metrics; `npm run test:topic-routes` passed **1/1**, including durable export and history erasure; `npm run test:skeleton` passed **20/20**; style compliance passed **2/2**; typecheck and targeted ESLint passed. The final production build succeeded with 44 generated static pages after a workspace-permission retry; it emitted the existing app-shell `<img>` and two unused eslint-disable warnings. `git diff --check` passed. Browser and database checks use local synthetic fixtures only. Phase 08B remains Partially Complete because the intermittent outer-page scroll issue was not reproduced, and separate skeleton/empty-state screenshot evidence is absent.

## Phase 08C focused validation record

`npx playwright test tests/e2e/phase08c-refinements.spec.ts` passed **1/1** using the root Playwright configuration and the existing loopback-only MongoMemoryServer fixture, with the Phase 08A/08B synthetic additions enabled. It checks the six-item first page, reduced-motion visibility, combined topic/type filtering, cleared and empty search results, a filtered five-item odd grid, the four-item final page and visible range, no horizontal document overflow at 320/390/768/1024/1440px, due and caught-up review actions, both empty-subject create paths, and Topic Detail list isolation. Its screenshot evidence is `phase08c-subject-flashcards-desktop-1440.png`, `phase08c-subject-flashcards-mobile-390.png`, `phase08c-subject-flashcards-odd-items.png`, `phase08c-subject-flashcards-final-page.png`, and `phase08c-review-reminder-caught-up.png` under `docs/ABII_V2/evidence/`.

The Subject Detail route loader represents its initial Topics tab. All Flashcards is selected client-side and has no naturally reachable separate loading state, so its skeleton is not shown by the route loader. `npm run test:skeleton` covers the unchanged route skeleton; no unreachable skeleton state was added. The approved Phase 08B answer treatment retains its known contrast limitation: primary pink text on the blush answer surface is below WCAG AA for normal-sized text. No production database, environment configuration, deployment, or real learner data was used.

TypeScript passed through both `npm run typecheck` and the production build; targeted ESLint passed; `npm run test:style-compliance` passed **2/2**; `npm run test:skeleton` passed **20/20**. The one final `npm run build` succeeded after retrying the same command with workspace permission when the default sandbox hit `EPERM` creating an existing `.next` route directory; it generated **44** static pages and reported only the existing app-shell `<img>` warning and unused eslint-disable warnings in `lib/mongodb.ts` and `lib/quiz/normalize.ts`. `git diff --check` passed.

No separate browser theme-isolation suite was run; scope remained within learner components and the authenticated synthetic-fixture flow. Owner visual review remains pending; Phase 08C is implemented but is not presented as globally release-ready.

## Phase 08C.1 focused validation record — historical, superseded by 08C.2

`npx playwright test tests/e2e/phase08c-refinements.spec.ts` passed **2/2** using the root configuration and synthetic loopback-only MongoMemoryServer fixture, with the Phase 08A/08B and Phase 08C.1 additions enabled. Browser measurements assert the six-card 1440px row boundaries within 1px, paired card heights and answer bottoms, 8/4 collection/support placement, 44px toolbar and card controls, 18px icons, 16px workspace gaps, 20px card padding, 16px answer padding, 20px divider-to-topic spacing, 8px topic-to-question spacing, and 15px/24px question typography. The adaptive fixture checks 6, 5, 4, 3, 2, 1, and 0 visible cards, including a long topic, long question and answer, wrapped enumeration, and unbroken text. Functional checks cover filters, pagination, reduced motion, reminder actions, and Topic Detail isolation. Responsive no-overflow checks pass at 320, 390, 768, 1024, and 1440px.

Evidence: `phase08c1-editorial-workspace-desktop-1440.png`, `phase08c1-editorial-workspace-desktop-1440-lower.png`, `phase08c1-editorial-workspace-tablet-1024.png`, and `phase08c1-editorial-workspace-mobile-390.png`. TypeScript, targeted ESLint, style compliance (**2/2**), and skeleton regression (**20/20**) passed.

Subject Detail’s real route loader represents the initial Topics tab and no separate All Flashcards loading boundary is reachable; the existing skeleton suite is the applicable loader check, and no unreachable skeleton was created. Normal-sized primary pink answer text over the blush answer surface remains below WCAG AA contrast. No theme-isolation browser suite was run. The fixture server uses a loopback-only in-memory MongoDB instance and synthetic learners; no production database or deployment was used. Owner visual verification remains pending.

The final `npm run build` succeeded on the workspace-permission retry after the default sandbox denied creation of a generated `.next` route directory (`EPERM`). It generated **44** static pages. The build reported the existing app-shell `<img>` warning and unused eslint-disable warnings in `lib/mongodb.ts` and `lib/quiz/normalize.ts`. `git diff --check` passed after the final documentation update.

## Phase 08C.2 unified workspace validation record

Run the focused check with the opt-in synthetic C2 fixture: set `ABII_TEST_PHASE08C2_FIXTURE=1` for the `npx playwright test tests/e2e/phase08c-refinements.spec.ts` command, then clear the variable. The fixture starts the root Playwright configuration’s loopback-only `MongoMemoryServer`; it creates a twelve-card subject/topic used only by this spec and leaves other suites’ fixture data unchanged.

The final focused Playwright run passed **2/2** in Chromium. It covers actual Subject and Topic visible card counts from **0 through 10**, ten-card first pages, two-card final pages, page clamp after synthetic Topic deletions, topic/type search semantics, All Types counts, the scoped Study Topic route, and Add Flashcard visibility. Geometry assertions cover 8/4 independent summary sizing, natural Overview content groups, 5/3/2/2 and 5/2/2/3 toolbar tracks, one full-width column, 16px inter-card spacing, 20px desktop card padding, 16px mobile card padding and answer panels, 15px/24px questions, 44px action targets, 18px icons, reduced-motion opacity, and no horizontal overflow. Tested widths: **320, 390, 768, 1024, and 1440px**.

At 1440px the available workspace width is **1138px**. Subject Overview is **753.33px**, Review Reminder is **368.66px**, and both are **274px** high independently of card pagination/search results. Overview count tiles are equal at **169.83 × 76px**. The summary-to-toolbar and toolbar-to-first-card gaps both measure **16px**. Subject toolbar controls measure **467.16/275.50/179.67/179.67px**; the Topic toolbar’s measured track ratios pass **5/2/2/3**. Cards each span **1138px**; card and answer padding measure **20px** and **16px**; question text is **15px/24px**. Natural mastery spacing measures **12px** value-to-bar, **8px** bar-to-count, **12px** count-to-mode heading, and **8px** heading-to-indicators.

The final TypeScript check and targeted ESLint passed. Learner style compliance passed **2/2**; shared skeleton checks passed **20/20**. Browser screenshots were inspected and saved as `phase08c2-subject-editorial-library-desktop.png`, `phase08c2-subject-overview-natural-spacing.png`, `phase08c2-subject-empty-filter-results.png`, `phase08c2-subject-final-partial-page.png`, `phase08c2-subject-mobile-390.png`, `phase08c2-subject-mobile-cards-390.png`, `phase08c2-topic-editorial-list-desktop.png`, `phase08c2-topic-final-partial-page.png`, and `phase08c2-topic-mobile-390.png` in `docs/ABII_V2/evidence/`. The route loader remained too brief to capture a Topic skeleton image; its source structure is covered by the 20/20 skeleton suite. A dedicated learner/Admin theme-isolation browser suite was not run. The standard production build first hit `EPERM` creating `.next/server/app/api/admin`; the same `npm run build` succeeded with workspace write access, compiled successfully, and generated all 44 static pages. Existing warnings were the app-shell `<img>` and unused eslint-disable directives in `lib/mongodb.ts` and `lib/quiz/normalize.ts`. `git diff --check` passed.

## Phase 08C.3 Subject Summary validation

The focused C.3 browser run passed **2/2** using `ABII_TEST_PHASE08C2_FIXTURE=1` with the root Playwright configuration and loopback-only in-memory database. It covers Subject Overview geometry, five viewport widths (320/390/768/1024/1440), no horizontal overflow, equal count tiles, 8-column 2/2/4 grouping on desktop/tablet and equal half-width tiles on mobile, full-width mastery modes, and Edit/review controls. Reminder fixture states cover due count 12, singular due count 1, zero due with an existing card, and an empty subject with no topics; mastery states assert 50% (1/2 cards) and 100% (2/2 cards). The existing C.4 preservation path covers ten visible cards, final-page count, filter counts, collection independence, and summary stability. The route-level loader remains Topics-first; no separate All Flashcards skeleton is reachable. Existing skeleton checks passed **20/20**.

At 1440px: 1138px workspace, 753.33px Overview / 16px gap / 368.66px Reminder, 294px natural grid row height, 20px panel padding, 711.33px internal content width, 8 columns, and 12px gaps. Equal statistic tiles measured 168.83×100px; the mastery region measured 349.67px; mode indicators span 711.33px. Header-to-content 16px; icon-to-label, label-to-value, mastery header-to-bar, and bar-to-count 8px; mode heading-to-indicator 12px. Typography measured 12px labels, 30px values, and 13px mode heading; review CTA measured 44px. Outer headers aligned within 1px.

Inspected evidence: `phase08c3-subject-summary-desktop-1440.png`, `phase08c3-subject-summary-tablet-768.png`, `phase08c3-subject-summary-mobile-390.png`, `phase08c3-subject-summary-caught-up.png`, `phase08c3-subject-summary-empty.png`, `phase08c3-subject-summary-panel.png`, `phase08c3-subject-workspace-preservation.png`, `phase08c3-subject-empty-filter-results.png`, and `phase08c3-subject-mobile-cards-390.png` under `docs/ABII_V2/evidence/`.

The standalone unchanged Topic Detail C.2 browser regression failed at the last deletion: its API returned 200 and its success toast appeared, but the visible page still showed two cards when the test expected one after page clamp. The same result occurred in the combined suite. Topic Detail source was not changed in Phase 08C.3; retain this as an unresolved preservation regression and do not report the entire C.2 suite as passing. TypeScript, focused ESLint, style compliance (**2/2**), skeleton (**20/20**), impeccable layout scan (no findings), SVG XML parsing, production build, and final diff checks are reported in the implementation log after completion. Primary-pink normal text on blush retains the existing documented contrast limitation. No production data or deployment was used.

Final Phase 08C.3 verification supplement: the single requested production build passed after retrying with workspace write access (the sandbox denied `.next/server/app/api/admin`). It compiled and generated **44/44** static pages. Existing build warnings were the app-shell `<img>`, two unused ESLint-disable directives, and transient missing `/_error` build-manifest notices; build exit code was 0. Final `git diff --check` passed after the documentation updates. The separate `verification-before-completion` skill is not installed in the listed skill roots; TypeScript, targeted ESLint, focused Playwright, style, skeleton, layout scan, visual inspection, and diff checks were run directly.


### Phase 08E focused verification

Use `tests/e2e/phase08e-refinements.spec.ts` with the isolated fixture and `ABII_TEST_PHASE08C2_FIXTURE=1` and `ABII_TEST_PHASE08E_FIXTURE=1`. Evidence lives in `docs/ABII_V2/evidence/phase08e/`. Reproduction of the reported intermittent outer-document scroll remains an open acceptance gate; partial passing measurements must not be treated as proof of a fix.


### Phase 08F modal verification

Use the root Playwright configuration and isolated fixtures with `ABII_TEST_PHASE08C2_FIXTURE=1` for `tests/e2e/phase08f-modals.spec.ts`. Representative screenshots and measurements are stored in `docs/ABII_V2/evidence/phase08f/`. Verify all four excluded editor states, Admin/public isolation, focus and scroll behavior, and destructive-operation policies before declaring the phase complete.

### Adaptive Quiz Workspace V4.1 verification

Permitted source-only checks for this implementation are `npm run typecheck`, targeted ESLint on `components/review/quiz-session.tsx`, `components/review/quiz-answer-feedback.tsx`, and `components/ui/study-page-skeletons.tsx`, plus `git diff --check`. Do not run Playwright, browser automation, app servers, screenshots, database connections, integration tests, builds, or deployment for this task. Responsive, animation, and visual acceptance require the user's manual browser review.

### Adaptive Quiz Workspace V4.2 verification

Passed npm run typecheck, targeted ESLint for the three changed presentation files and two updated test files, npm run test:skeleton (20/20), and node --conditions=react-server --import ./scripts/register-typescript.mjs --test scripts/quiz-answer-feedback.test.ts (2/2). The tests cover skeleton structure and feedback data formatting. They do not measure rendered geometry or motion.

For manual review, check guidance, correct, and incorrect states at desktop and at 320px, 375px, and 390px. Inspect mascot centering and bottom contact, wrapped choices and their indicator alignment before and after grading, long answer expansion, and the reduced-motion setting.

### Learning Analytics & Activity Refinement V2.3 verification

Use npm run typecheck, targeted npx --no-install eslint on modified application, analytics, skeleton, and test source, and git diff --check. Isolated tests run with node --conditions=react-server --import ./scripts/register-typescript.mjs --test scripts/learning-activity.test.ts scripts/study-day.test.ts scripts/learner-style-compliance.test.ts scripts/skeleton-system.test.ts. The existing progress-analytics integration suite starts MongoMemoryServer and is outside this task's verification scope.

Manual review covers all Completion type counts and zero/full stacks, the calendar at 320px, 375px, 390px and desktop, month/year navigation, rapid switching, date selection and dismissal, keyboard and touch inspection, history clearing, and count agreement with Progress in the same study timezone. Also check all Progress periods, tooltip placement, card alignment, loading transitions, and reduced-motion behavior.

Verification passed on 2026-12-04. TypeScript, targeted ESLint on all 16 modified source and test files, and git diff --check passed. The isolated command passed 35/35 tests across learning activity, study days, style compliance, and skeletons. Browser and database verification remain pending.

#### Study Calendar heatmap regression

Run node --conditions=react-server --import ./scripts/register-typescript.mjs --test scripts/study-calendar-option.test.ts. The isolated test applies the actual options with ECharts' in-memory SVG renderer. It reproduced the missing-visualMap exception before the fix and passed for initial rendering, date selection, an empty historical window, and replacement with the current window.

#### Study Calendar V2.2 interaction and history regression

`node --conditions=react-server --import ./scripts/register-typescript.mjs --test scripts/study-calendar-option.test.ts` exercises ECharts' in-memory SVG option application and checks the hidden piecewise visualMap, fixed thresholds, omission of future points, stable full calendar range, zero-count historical dates, January-of-creation-year navigation, cross-year context, malformed/future month rejection, and synthetic popover placement and pointer alignment. `scripts/learning-activity.test.ts` retains the isolated ownership and cleared-history filter checks plus completion deduplication and timestamp precedence. These tests do not prove actual browser cell sizing, canvas hit targets, or overlay rendering.

For this refinement, permitted verification is TypeScript, targeted ESLint, isolated calendar/activity/study-day/skeleton/style suites, and `git diff --check`. Browser, Playwright, screenshots, Next.js servers, and live database checks are intentionally not run. Manual review remains necessary for pointer alignment and edge flipping, selected/focus outlines, 320/375/390px and desktop square geometry, picker keyboard/focus behavior, scrolling and mobile navigation chrome, historical account boundaries, and live count consistency after a history clear.

### Mascot-assisted Review Workspace & Synchronized Motion V1

The focused Dashboard regression uses the repository's root Playwright configuration and synthetic fixture account. It checks the due-state copy and destinations, no duplicate initial browser request to `/api/dashboard/study-calendar`, aligned desktop card bounds, stacked full-width mobile actions, and captures desktop/mobile evidence. The isolated `scripts/dashboard-review-presentation.test.ts` covers due/caught-up/empty/unavailable semantics and the initial calendar-window skip logic.

Manual acceptance should still inspect actual mascot alpha-bound placement at 320/375/390px and desktop, all caught-up and empty-library visual states, calendar initial error and retry, desktop viewport-entry synchronization, independent mobile viewport entry while the calendar begins off-screen, reduced motion, and history navigation after the initial server payload. Isolated browser fixtures do not verify live learner data or production database behavior.

Mascot-assisted Review Workspace V1 source verification (2026-12-04): `npm run typecheck` passed; targeted `npx --no-install eslint` on the modified Dashboard, chart, motion, mascot, helper, skeleton, and regression files passed; the combined isolated command for `scripts/dashboard-review-presentation.test.ts`, `scripts/study-calendar-option.test.ts`, `scripts/learning-activity.test.ts`, `scripts/study-day.test.ts`, `scripts/skeleton-system.test.ts`, and `scripts/learner-style-compliance.test.ts` passed 45/45; and `git diff --check` passed. The latter printed only Git's existing LF-to-CRLF conversion notices. The Progress analytics test was skipped because it starts MongoMemoryServer. No Playwright, browser, server, screenshot, live database, build, or deployment command was run for this verification. The two `dashboard-review-v1-*` image files currently present in the workspace were not created or verified in this run; they are viewport-sized artifacts and do not establish full-page or responsive acceptance.
Playwright follow-up: after the source-only run above, the focused Dashboard review/calendar case was run with `ABII_TEST_PHASE08C2_FIXTURE=1` against the root Playwright configuration and synthetic loopback MongoMemoryServer fixture. The test case passed 1/1, including current-month server seeding, zero initial browser calendar requests, desktop panel alignment, mobile action stacking, and no page overflow. The Playwright process remained open after reporting the passing case while fixture teardown was idle; it was interrupted and the spawned fixture processes exited. Treat the case assertions as passed, with runner shutdown not cleanly confirmed. The captured and inspected viewport screenshots are `docs/ABII_V2/evidence/dashboard-review-v1-desktop.png` and `docs/ABII_V2/evidence/dashboard-review-v1-mobile-390.png`; they show the review/calendar row, not a full-page capture.

### Today's Review Minimalist Refinement verification

The latest Dashboard treatment supersedes the V1 mascot-composition guidance for Today?s Review only. The shared official mascot asset and Subject Detail reminder remain in use. The V1 viewport captures, if retained in the evidence directory, show the superseded Dashboard treatment and are not evidence for this refinement.

The new isolated assertion in `scripts/dashboard-review-presentation.test.ts` checks that the review panel uses the blush surface without mascot imports or a reserved 60/40 content column, and that the paired skeleton contains no mascot placeholder. `scripts/skeleton-system.test.ts` also checks the revised paired skeleton structure. Verify with `npm run typecheck`, targeted ESLint for modified source/test files, the isolated Dashboard presentation, Study Calendar option/activity/study-day, skeleton, and learner-style suites, and `git diff --check`. Browser automation and screenshot capture remain outside this refinement?s verification scope.
Today's Review Minimalist Refinement verification (2026-12-04): `npm run typecheck` passed. Targeted ESLint passed for `components/dashboard/dashboard-review-panels.tsx`, `components/dashboard/dashboard-review-calendar-skeleton.tsx`, `components/ui/abii-page-hero.tsx`, `scripts/dashboard-review-presentation.test.ts`, and `scripts/skeleton-system.test.ts`. The isolated presentation, Study Calendar option/activity, study-day, skeleton, and learner-style command passed 46/46. `git diff --check` passed with existing LF-to-CRLF notices. No browser or Playwright command was run for this refinement; the V1 Dashboard viewport captures depict the superseded mascot layout and should not be used to accept this version.