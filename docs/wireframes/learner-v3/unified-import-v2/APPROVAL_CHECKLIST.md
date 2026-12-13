# Consolidated design approval checklist — 64 requirements

Status: Pending user approval. Checking these items approves the design and behavior specification, not a claim that implementation or QA has passed.

## A. Scope and navigation (01–08)
- [ ] 01. Unified Import Studio V2 uses IS2.1, SU2.2, SP2.2, PI3.1, IR2.1 and IC2.1.
- [ ] 02. One Add Flashcards dropdown in Topic Detail: Create manually, Paste & Import, Import from File.
- [ ] 03. Existing manual editor and saved-card actions are unchanged.
- [ ] 04. Dedicated import workspace within the existing owned topic ancestry; no learner sidebar entry.
- [ ] 05. Import from File remains the current Smart Import AI workflow; no invented separate file engine.
- [ ] 06. Paste is deterministic, independent of AI availability and does not consume provider quota.
- [ ] 07. Both methods share the review presentation and compatible validation/save abstractions.
- [ ] 08. No unnecessary statistics, summary cards, sidebars or success dashboard; essential warnings remain visible.

## B. Steps and responsive workspace (09–16)
- [ ] 09. IS2.1 one white segmented surface with subtle active blush cell.
- [ ] 10. File steps Upload/Generate/Review/Save; paste steps Paste/Review/Save.
- [ ] 11. Completed check, active label, pending number; semantic current step and non-color cues.
- [ ] 12. Steps are state indicators, not unrestricted tabs; transitions reflect real actions.
- [ ] 13. 12-column full-width workspace; no narrow centered cap or redundant panel.
- [ ] 14. Adaptive equal steps at 1440/1024/768/390/320; wrap or 2×2 fallback only if needed.
- [ ] 15. Natural-height sections, spacious gaps, mobile stacked actions and no horizontal overflow.
- [ ] 16. Existing shell, navigation, breadcrumb and topic destination retained.

## C. File upload and processing (17–27)
- [ ] 17. SU2.2 single white full-width upload surface with concise instruction.
- [ ] 18. Existing PDF/DOCX/PPTX picker, drag/drop, one-file limit and actual size config.
- [ ] 19. Selected file metadata, replace/remove, consent reset, Generate disabled until valid and consented.
- [ ] 20. Privacy/provider disclosure before transmission; no auto-upload on selection.
- [ ] 21. Existing server checks, file integrity/extraction limits and safe rejection of invalid documents.
- [ ] 22. SP2.2 one restrained processing surface; horizontal Upload/Extract/Generate/Validate grid.
- [ ] 23. Actual authoritative stage updates; no fake percentages/timing.
- [ ] 24. Cancel/confirm, same-job reconnect, last known state and safe unrecoverable retry.
- [ ] 25. Duplicate generation guard, bounded execution and existing quota/usage reconciliation.
- [ ] 26. Unavailable, auth, timeout, quota, unsupported and provider error states remain actionable.
- [ ] 27. Preserve source evidence, partial coverage and skipped-section truthfulness.

## D. Paste & Import (28–39)
- [ ] 28. PI3.1 single full-width Pure Writing Studio and large accessible textarea.
- [ ] 29. Copy AI Prompt in editor header; no external AI shortcut panel; existing toast or selectable fallback.
- [ ] 30. Prompt asks for literal tab/newline and source-grounded self-contained cards.
- [ ] 31. Default auto detection, tab/newline preference, deterministic ambiguity fallback.
- [ ] 32. Collapsed import format disclosure; supported alternatives and explicit custom separators.
- [ ] 33. Normalize BOM/CRLF; strip only unambiguous outer code fence; preserve Unicode and punctuation.
- [ ] 34. Handle quoted CSV or flag ambiguity; reject invalid/conflicting delimiters and malformed rows without silent loss.
- [ ] 35. Live detected count, empty/invalid state and clear/discard safeguards.
- [ ] 36. Preserve original text, format and row references; correct or explicitly exclude invalid rows.
- [ ] 37. Standard default, explicit Enumeration editing via existing schema; no guessing by commas.
- [ ] 38. Independent bounded paste limits, server revalidation, escaped rendering and no AI requests.
- [ ] 39. Back retains paste input; guard edits before reparse; honest tab-local lifetime and no false refresh restoration.

## E. Unified review (40–51)
- [ ] 40. IR2.1 heading, one count, Select all, full-width rows, pagination, bottom save action only.
- [ ] 41. Extract/reuse actual FlashcardStudioRows presentation; no visual regression to library cards.
- [ ] 42. Preserve exact type label, header/divider, question typography, answer panel and spacing.
- [ ] 43. Preserve Standard and Enumeration preview, first three items, +N more, full answer on View.
- [ ] 44. Draft checkbox and View/Edit/Remove actions use scoped handlers, never saved-card mutations.
- [ ] 45. Existing global view/edit/remove modals, validation, focus management and source excerpt when available.
- [ ] 46. Exact matches excluded from saving; potential duplicates unchecked initially and clearly marked.
- [ ] 47. Explicit Select all includes eligible potential matches as existing contract; indeterminate and cross-page selection correct.
- [ ] 48. Ten cards/page, existing pagination, clamp after removal, no loss of edits/selection across pages.
- [ ] 49. Contextual duplicate/coverage/expiry/AI caveat and source info; no redundant panels or silent exclusions.
- [ ] 50. Distinct no cards, all duplicates, all removed, no selection, validation error, expired and auth states.
- [ ] 51. Save selected count authoritative; no save without valid selection; guarded dirty exit.

## F. Save, security and completion (52–59)
- [ ] 52. Existing permissions, trusted origin, ownership, schema, duplicate race and limit checks on server.
- [ ] 53. Idempotent save and safe persistence; repeated click/retry cannot duplicate records.
- [ ] 54. Pending and uncertain/partial writes lock selection; retry identical request; definite failures recover appropriately.
- [ ] 55. Reconcile saved/skipped/failed before reporting; preserve drafts on recoverable failure.
- [ ] 56. IC2.1 direct owned Topic Detail return + existing toast only on confirmed outcome; all skipped gets info, no uncertain redirect.
- [ ] 57. Existing library counts, mastery initialization, cache refresh, badge/notification and review integrations preserved.
- [ ] 58. Admin controls, audit, provider secrets, usage/quota, privacy, temporary extraction and TTL preserved; paste independent of AI.
- [ ] 59. No permanent raw file/paste storage or raw logs beyond existing justified policy; AI pause does not block valid reviewed saves.

## G. Design system and verification (60–64)
- [ ] 60. Existing 60–30–10 palette, Onest, hero 280/240/180 and official mascot, button/checkbox/modal tokens preserved.
- [ ] 61. Accessible keyboard/44px targets, aria labels, focus return, live status, wrapping and contrast audit.
- [ ] 62. Geometry-matched loading skeletons for upload/paste/process/review; stable scroll and synchronized hero readiness.
- [ ] 63. Strict viewport entry, 120ms stagger/240ms cap, reduced motion and observer fallback.
- [ ] 64. Inspect latest actual source before one consolidated implementation; static/isolated checks and manual five-width QA, no Playwright, server, DB, production build or deployment in this handoff; report blockers honestly.
