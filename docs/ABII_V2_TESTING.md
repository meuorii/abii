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
