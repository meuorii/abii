# Abii Review Cycle V3 — Consolidated approval checklist

Design families and QR2.2 Option B were approved for this reference package. The checklist below is the **implementation approval gate**, not a claim that app changes or validation have been completed. Review actual SVGs and source before implementing. Check each item once explicitly approved for implementation.

## Shared layout, design and behavior
- [ ] 01. Use this package and actual current source as implementation references; update actual app files, not just wireframes.
- [ ] 02. Full-width equal outer boundaries for all main sections except S3.1 internal 5:7 band.
- [ ] 03. Preserve shell, navigation, breadcrumbs, destinations and ownership checks.
- [ ] 04. Shared 180/240/280 hero minimum heights, text + official mascot only; preserve existing copy unless explicitly approved.
- [ ] 05. Onest, approved brand/semantic tokens, borderless white surfaces; internal dividers and accessible focus remain.
- [ ] 06. Responsive 24/20/16 spacing/radius/padding targets; natural wrapping; no page overflow or clipping.
- [ ] 07. Accessible labels, roles, keyboard interactions, focus, 44px minimum targets and reduced motion.
- [ ] 08. Matching responsive skeletons, known-state geometry, no fabricated values.
- [ ] 09. Initial synchronized readiness, strict viewport reveals, 120ms stagger/240ms cap, observer fallback and focus reveal.
- [ ] 10. Ordinary tab/filter/answer/update/disclosure changes do not replay page entrance.

## Overview P3.1 + Q2.1
- [ ] 11. Full-width practice card, 30:70 blush/editorial split, no additional mascot, responsive stacking.
- [ ] 12. Accurate due count, reviewed today and attempts; existing due and custom actions.
- [ ] 13. Due/caught-up/empty/unavailable states; Custom Review sole primary when caught up.
- [ ] 14. Minimal tabbed due queue and Continue Learning with accurate unfinished count.
- [ ] 15. Remove duplicated standalone stats, progress donut, recent subjects/topic browsing from Overview only; preserve access through current routes.
- [ ] 16. Complete four labels/counts, native single-line horizontal scrolling on mobile; no page overflow or truncation.
- [ ] 17. Typography-only topic groups; complete expanded questions, actual scheduling reasons, warning/guide.
- [ ] 18. Preserve resume/discard, confirmation, saved answers and errors/empty states.

## Setup S3.1
- [ ] 19. 5:7 filter/scope when comfortable; stack constrained widths; modes and summary full-width.
- [ ] 20. Preserve actual two filters, three scopes and dependent selectors/initial URL preselection.
- [ ] 21. Four existing modes, four/two/one responsive grid, accurate eligibility and selected/unavailable states.
- [ ] 22. Live summary and actual requirement-based Scope Mastery with applicable mode indicators.
- [ ] 23. Disabled Start Review when invalid, starting guard, existing error/retry, empty and unavailable states.
- [ ] 24. Preserve quiz-start payload and actual generation/eligibility/mastery rules.

## Session QS4.2
- [ ] 25. Full-width progress strip, question canvas and collapsed details; no centered 880px cap or persistent sidebar.
- [ ] 26. Preserve all five internal question renderers, including Mixed / Random dispatch.
- [ ] 27. Preserve circular choice markers, recessed identification, horizontal True/False, inline enumeration options and indexed inputs.
- [ ] 28. Preserve answer selection, keyboard/form semantics, saved result locking, item-level outcomes and real validation.
- [ ] 29. Approved feedback above answers: 40:60, 192/144px minimums, official three assets and alpha anchoring.
- [ ] 30. Preserve long-answer disclosure, hint and reaction behavior; no extra decorative feedback art.
- [ ] 31. Preserve auto-next 2/3/5s, doubled wrong delay, countdown and preference handling.
- [ ] 32. Preserve Check/Submit/Next/Finish actions and pending duplicate prevention; no Previous action.
- [ ] 33. Full-width collapsed details, flat metrics, actual Next Up and adaptive round information.
- [ ] 34. Essential error/round notices outside collapsed panel; preserve server-confirmed retry/mastery/completion.
- [ ] 35. Exit confirmation, saved answers and resume/discard integrity.

## Completion C1.3
- [ ] 36. R4.1 white donut + three primary metrics + three supporting metrics strip; no duplicated accuracy cards.
- [ ] 37. Preserve saved results, actual date/time, unique cards versus attempts, empty/unavailable accuracy states.
- [ ] 38. T4.1 exactly three equal performance tiles at comfortable widths, stacked mobile; neutral not-attempted state.
- [ ] 39. Keep ECharts accuracy donut and 100% stacked bars; ratios from summed actual attempts, not averaged percentages.
- [ ] 40. Map both enumeration renderers to corresponding MC/ID; TF alone; no fourth category for Mixed / Random.
- [ ] 41. Same reporting mapping drives type filter; no change to internal types, saved grading or payloads.
- [ ] 42. Direct selectable performance tiles, clear filter, combined All/Correct/Incorrect counts; charts unchanged by review filters.
- [ ] 43. QR2.2 B: complete filtered attempt collection, no recent-only limit or View All/Show Recent toggle.
- [ ] 44. Individual collapsed disclosure rows; multiple expanded allowed, panel mounts only while expanded.
- [ ] 45. Preserve newest-first saved attempt ordering and original numbering, answers, item-level results, missing items.
- [ ] 46. 50:50 answer comparison where comfortable, stacked mobile; no content clipping.
- [ ] 47. Only list scrolls; 480/420/360px adaptive caps plus short-viewport constraint; sparse and empty natural height.
- [ ] 48. Native touch/keyboard scrolling, stable scrollbar gutter, natural boundary chaining; fixed external header/filters/footer.
- [ ] 49. Filter changes reset list scroll only, maintain focus and reconcile disclosure IDs; empty-result recovery.
- [ ] 50. QR2.2 skeleton uses collapsed row geometry and known collection size or neutral fallback.
- [ ] 51. N1.1 one Review Again primary and three secondary links; preserve actual conditional subject destination.
- [ ] 52. Preserve repeat review loading/error/retry, saved results recovery, confetti newly completed only, reduced motion.

## Scope and verification
- [ ] 53. Preserve existing APIs, authorization, sessions, scheduling, adaptive mastery, quiz generation, scoring, and saved data. No database migration for reporting categories.
- [ ] 54. Reuse shared components/tokens and existing chart/motion infrastructure; no unrelated redesign.
- [ ] 55. Update active documentation and implementation log, preserve historical wireframes.
- [ ] 56. If subsequently approved for implementation: focused TypeScript, ESLint, isolated tests and git diff checks; report actual results and manual validation checklist.
- [ ] 57. No Playwright, browser automation, servers, database execution, production build or deployment for this reference task (and preserve restrictions in subsequent implementation prompt unless user changes them).
- [ ] 58. Actual artwork/Onest and runtime geometry/accessibility remain to be verified during implementation. Do not claim runtime verification from static references.
