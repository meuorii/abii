# Abii V2 learner implementation roadmap

Preferred workflow for all phases: GPT 6 Luna, Medium reasoning. Workload labels are relative estimates, not time or token guarantees.

| Phase | Implementation | Workload | Status | References |
|---|---|---|---|---|
| 01 | Global Design System Foundation | Medium–High | Complete | `01-design-system/` |
| 02 | Application Shell, Dashboard & Unified Modals | Medium–High | Complete | `02-dashboard/`, `09-shared-modals/` |
| 03 | Complete My Subjects Ecosystem | High | Complete | `03-subjects/`, relevant shared modals |
| 04 | Complete Review & Quiz Ecosystem | High | Implemented — Pending Automated Verification | `04-review/`, relevant shared modals |
| 05 | Progress & Badges | Medium–High | Refinement Complete — Pending Owner Visual Review | `05-progress/`, `06-badges/` |
| 06 | Settings & Profile | Medium–High | Not Started | `07-settings/`, `07-profile/` |
| 07 | Notification Center & Shared Feedback | Medium | Not Started | `08-notifications/` |
| 08 | Global Refinement & Regression Validation | Medium–High | Not Started | Entire finalized set, inspected selectively |

Reference paths are relative to `docs/wireframes/learner-v2/`.

Status values: Not Started, In Progress, Complete, Partially Complete, Blocked. Phases 01–03 are complete after their responsive checks, isolated E2E suites, builds, and evidence reviews. Phase 04 has manual visual approval; its one-time legacy browser rerun verified Dashboard due-review navigation and intent, then failed in a later reduced-motion setup scenario. Phase 05 implementation, focused isolated browser checks, and screenshot review are complete; owner visual review remains pending. Phases 06–08 remain Not Started, so this roadmap does not represent the V2 redesign as complete.

## Phase status reconciliation and Phase 05 (2026-11-29)

The owner manually approved Phase 04's localhost visuals. The legacy `test:quiz-browser` rerun now completes Dashboard Start Due Review navigation to Review Setup with the due filter selected, but fails later when the Reduced Motion Subject has no eligible quiz and Start Review remains disabled. That later blocker remains an automated verification item; navigation was verified and assertions were not weakened.

Phase 05 implements the Progress analytics dashboard, ECharts activity/mastery/subject charts, the responsive 5/7 badges summaries, official-asset rarity progress, responsive badge details and featured selection modals, and matching skeletons. Focused Playwright uses isolated synthetic learners and saves reviewed evidence under `docs/ABII_V2/evidence/phase05-*`. Typecheck, targeted ESLint, style and skeleton suites, data regressions, browser checks, build, and diff results are recorded in the implementation log and testing guide. The owner has not yet reviewed Phase 05 visuals.

The 2026-11-29 final Phase 05 refinement standardizes learner statistic cards with the branded Option B header across Dashboard, Subjects, Review/Quiz, Progress, and Badges, aligns skeletons, and makes the Rarity Collection fill its responsive panel evenly. Focused responsive browser checks and final static/build checks are recorded in the implementation log. This refinement is complete; owner localhost visual review for Phase 05 remains pending. Phase 06 remains Not Started.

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
