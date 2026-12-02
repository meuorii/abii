# Abii V2 learner implementation roadmap

Preferred workflow for all phases: GPT 6 Luna, Medium reasoning. Workload labels are relative estimates, not time or token guarantees.

| Phase | Implementation | Workload | Status | References |
|---|---|---|---|---|
| 01 | Global Design System Foundation | Medium–High | Complete | `01-design-system/` |
| 02 | Application Shell, Dashboard & Unified Modals | Medium–High | Complete | `02-dashboard/`, `09-shared-modals/` |
| 03 | Complete My Subjects Ecosystem | High | Complete | `03-subjects/`, relevant shared modals |
| 04 | Complete Review & Quiz Ecosystem | High | Implemented — Pending Automated Verification | `04-review/`, relevant shared modals |
| 05 | Progress & Badges | Medium–High | Complete | `05-progress/`, `06-badges/` |
| 06 | Settings & Profile | Medium–High | Complete | `07-settings/`, `07-profile/` |
| 07 | Notification Center & Shared Feedback | Medium | Complete | `08-notifications/` |
| 08A | Global Layout, Collection Pagination, Flashcard Studio & Due Review Queue | Medium–High | In Progress — Verification Pending | Dashboard, Subjects, Review |
| 08B | Flashcard Studio Refinement & Progress Reliability | Medium–High | Partially Complete | Subject Detail, Topic Detail, Progress |
| 08C | Subject Detail All Flashcards — Balanced Editorial Bento | Medium | Superseded by 08C.2 | Subject Detail |
| 08C.1 | Subject Detail All Flashcards — Refined Editorial Workspace | Medium | Superseded by 08C.2 | Subject Detail |
| 08C.2 | Unified Editorial Flashcard Workspace | Medium | Implemented — Owner Visual Review Pending | Subject Detail, Topic Detail |
| 08J | Global Admin Motion System | Medium | Implemented — Owner Visual Review Pending | Admin Overview, Users, Analytics, Performance, Security, Announcements, Support, Settings |

Reference paths are relative to `docs/wireframes/learner-v2/`. The 08C and 08C.1 bento/refinement directions are historical and superseded by 08C.2. Phase 08C.2 uses A.3 Editorial Library and C.4 Spacious Editorial List: an independent 8/4 Subject Detail summary above controls, shared one-column full-width cards, and ten-item pagination for Subject Detail and Topic Detail. Focused synthetic browser evidence and final verification are recorded below and in the testing guide; owner visual acceptance remains pending.

Status values: Not Started, In Progress, Complete, Partially Complete, Blocked. Phases 01–03 are complete after their responsive checks, isolated E2E suites, builds, and evidence reviews. Phase 04 has manual visual approval; its one-time legacy browser rerun verified Dashboard due-review navigation and intent, then failed in a later reduced-motion setup scenario. Phase 05 is complete following the owner's approval of the final statistic-card and Rarity Collection refinement. Phase 06 is Complete following explicit owner visual approval; the legacy profile browser script still stops at an outdated mascot selector before account workflows. Phase 07 is Complete following focused isolated verification, reviewed screenshots, and a successful production build. Phase 08A remains In Progress pending owner review. Phase 08B is Partially Complete: focused implementation and synthetic checks passed, while the intermittent outer-page scroll issue was not reproduced and separate skeleton/empty-state screenshot evidence is outstanding.

## Phase status reconciliation and Phase 05 (2026-11-29)

The owner manually approved Phase 04's localhost visuals. The legacy `test:quiz-browser` rerun now completes Dashboard Start Due Review navigation to Review Setup with the due filter selected, but fails later when the Reduced Motion Subject has no eligible quiz and Start Review remains disabled. That later blocker remains an automated verification item; navigation was verified and assertions were not weakened.

Phase 05 implements the Progress analytics dashboard, ECharts activity/mastery/subject charts, the responsive 5/7 badges summaries, official-asset rarity progress, responsive badge details and featured selection modals, and matching skeletons. Focused Playwright uses isolated synthetic learners and saves reviewed evidence under `docs/ABII_V2/evidence/phase05-*`. Typecheck, targeted ESLint, style and skeleton suites, data regressions, browser checks, build, and diff results are recorded in the implementation log and testing guide. The owner has not yet reviewed Phase 05 visuals.

The 2026-11-29 final Phase 05 refinement standardizes learner statistic cards with the branded Option B header across Dashboard, Subjects, Review/Quiz, Progress, and Badges, aligns skeletons, and makes the Rarity Collection fill its responsive panel evenly. The owner approved this final refinement; Phase 05 is Complete. See the implementation log.

## Phase 06 Settings & Profile (2026-11-29)

Settings and Profile use the approved responsive card layouts, matching skeletons, shared confirmation modals, and the existing photo crop flow. The focused synthetic-fixture Playwright spec passed 2/2, with checks at 320, 390, 768, 1024, and 1440px, no horizontal overflow, and no browser console/page errors. Typecheck, targeted ESLint, style compliance, skeleton, crop, settings/profile source, sound, and notification regressions passed. The production build generated all 44 static pages. The broader legacy `test:profile-browser` exits before account workflows at an outdated assertion expecting the mascot entrance class on the outer wrapper; the shared hero keeps that class on its inner motion element, which this phase did not change. The owner has explicitly approved the Phase 06 interface; Phase 06 is Complete. Keep that legacy script issue for Phase 08.

## Phase 07 Notification Center & Shared Feedback (2026-11-29)

The authenticated Notification Center uses the global hero and official mascot, a responsive inbox/sidebar workspace, authoritative unread stat, preferences link, and category guide. The final approved refinement aligns four equal content-safe guide rows, grows the actual guide card into remaining desktop sidebar space, and replaces Load More with a six-item cursor-based page navigator. The reusable authenticated learner pagination is the controlled Editorial Footer (`components/ui/learner-pagination.tsx`); its consumers own page size and cursor history. Notifications keeps server-issued cursor boundaries, replaces rather than appends rows, retries failed transitions without losing the confirmed page, and resets on filter changes or external data changes. Progress sends `type=weekly_progress`. The shared notification rows, header bell, five-item mobile sheet, safe navigation, read synchronization, and backend contracts remain in place.

The focused final refinement passed the isolated browser check **1/1**, typecheck, targeted ESLint, notification regressions (**3/3** persistence/routes and **3/3** UI), skeleton (**20/20**), style compliance (**2/2**), and production build with **44** generated static pages. Screenshots for desktop, mobile, and the partial last page are saved in `docs/ABII_V2/evidence/phase07-pagination-*.png`. The first ordinary build attempt hit Windows `EPERM` creating a `.next` route directory; the same standard command succeeded on the workspace-permission retry. The only build warnings are the existing `<img>` warning and two unused eslint-disable directives. Phase 06 owner approval is recorded above; Phase 04's later Reduced Motion Subject eligibility failure and Phase 06's outdated profile selector remain accurately documented. Phase 08 remains Not Started.

Phase 03 is Complete after the Subjects routes, responsive statistics, scoped metrics, flashcard management, skeleton alignment, isolated browser suite, topic regressions, production build, and visual evidence review recorded in the implementation log.

The 2026-11-28 Phase 03 final refinement keeps that status Complete. It adds the dedicated Unfiled Subjects collection, fixes default topic-folder visibility, consolidates topic mastery, locks Topic Detail editor context for create and edit, and corrects modal primary-label contrast. See the refinement continuation in the implementation log for current regression results.

## Phase 04 source milestone (2026-11-29)

Review Overview, Setup, Quiz Session, and the existing Quiz Completion state now use the approved responsive compositions. Learner ECharts support is shared through a small chart renderer and centralized palette for the mastered-card donut and the two completion analytics. Review filters, scope/mode eligibility, saved-answer review, restart behavior, quiz handlers, and server contracts remain in place. Matching loading skeletons were updated. Focused isolated Playwright coverage passed 1/1; topic regressions passed 45/45; typecheck, style compliance, skeleton checks, lint, and the production build passed. The legacy due-review browser script failed before setup navigation, as recorded in the implementation log. Six synthetic-fixture screenshots are saved under `docs/ABII_V2/evidence/`. Phase 04 is **Implemented — Pending Visual Approval**; Phase 05 remains Not Started.

The 2026-11-29 Phase 04 adaptive sidebar and Due Review Queue refinement is implemented and focused Playwright coverage passes. Final build/static checks pass; the legacy Dashboard-to-Due Review browser flow remains an outstanding regression, and manual localhost visual approval is still pending. See the final refinement entry in the implementation log. Phase 05 remains Not Started.

The 2026-11-29 question feedback and learner mastery-circle refinement adds corrected saved-answer feedback, Next Up row alignment, and fixed 28/36/32px circle geometry. Focused unit/browser checks, typecheck, ESLint, style compliance, and `git diff --check` pass. The unresolved Dashboard navigation regression remains open; no production build was repeated. Phase 04 remains **Implemented — Pending Visual Approval** until manual localhost approval; Phase 05 remains Not Started.

## Phase 01 refinement status (2026-11-28)

Final global learner hero refinement is implemented and validated. Phase 01 is Complete: learner hero geometry, the full Phase 01 browser suite, the authenticated responsive matrix, quiz and skeleton checks, the dedicated Admin Settings isolation check, production build, and visual evidence review have passed. A later Admin test retry timed out in its security-evidence pagination flow before reaching Settings; see the implementation log. Phase 02 implementation is underway; Phase 03 remains Not Started.

## Phase 02 foundation milestone (2026-11-28)

The Dashboard V2 foundation, four independent statistics, responsive activity/subject/badge panels, honest empty/failure behavior, matching skeleton, and learner-only unified modal layout were implemented and validated. The final styling verification and closure are recorded in the implementation log. Phase 02 is Complete; Phase 03 remains Not Started.

## Phase 08C.2 — Unified Editorial Flashcard Workspace (2026-12-01)

The owner-reported excessive Overview spacing and card/sidebar height dependency were confirmed in the prior `justify-between` panel and shared subgrid/row-span implementation. Phase 08C.2 removes that bento coupling. Subject Overview and Review Reminder are now content-sized siblings in an 8/4 desktop summary row above the toolbar. Subject Detail and Topic Detail share C.4 full-width rows, topic metadata remains Subject-only, per-card actions remain View/Edit/Delete, and both local collections page at ten. The Topic Detail toolbar uses 5/2/2/3 tracks with a counted All Types selector; the Subject toolbar remains 5/3/2/2. Shared pagination drops the obsolete range/layout hooks; unrelated page sizes and notification cursors remain intact.

The Topic Detail loader uses the revised shared-list skeleton. The Subject Detail route loader remains Topics-first; its client-selected All Flashcards tab does not have an independently reachable loading state. Existing shell scroll ownership, hero/statistics, CRUD/review actions, filters, editor context, and backend contracts are preserved. Phase 08A remains In Progress and Phase 08B remains Partially Complete; this phase does not close either status or complete the overall roadmap.

## Phase 08C.3 — Subject Summary Refinement (2026-12-01)

The Subject Overview’s two small count tiles beside a tall mastery column left unused space below the counts. Option A restructures it to an 8-column internal grid: Total Flashcards and Due for Review use two tracks each, Overall Mastery uses four, and Mastery by Quiz Mode occupies a full-width row below a divider. On mobile the tiles stay equal, mastery spans the row, and quiz modes use 2×2 horizontal icon/label items. Review Reminder retains its official mascot, adaptive states, and subject-scoped actions while aligning its title with Subject Overview. C.4 cards, ten-item paging, toolbar, Topic Detail, and scroll ownership remain unchanged. Status: **Implemented — Owner Visual Review Pending**; Phase 08A/08B statuses remain unchanged.


### Phase 08E — in progress

Navigation, completion workspace, and mastery-chart refinements are implemented for review. The intermittent outer-document scroll report is not yet reproduced or verified as fixed; remaining acceptance evidence is recorded in the implementation log.


### Phase 08F — in progress

The shared editorial modal presentation and initial Subjects, badge, personal, and review consumer changes are implemented. Full thirty-presentation browser coverage, owner review, and remaining acceptance checks are not complete.
### Phase 08I — Global Admin Hero Unification (2026-12-02)

The eight Admin route heroes now share the learner global hero component, measured official mascot crops, approved eyebrow copy, and responsive skeleton. Responsive layout captures are recorded under `docs/ABII_V2/evidence/phase08i/`. Implementation is in place; clean browser regression closure remains pending because the isolated Admin harness reports unrelated hydration warnings and the learner fixture seed currently fails before startup. See the implementation log for verification details.
