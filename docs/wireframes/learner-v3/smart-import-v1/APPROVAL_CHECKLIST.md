# Consolidated approval checklist — 64 requirements

Mark only after review. All items below are proposed for one implementation phase.

## A. Workflow & entry (1–8)
- [ ] 01. One phase; use user's selected Astra coding model, if available.
- [ ] 02. Four steps only: Upload → Generate → Review → Save.
- [ ] 03. Import from File secondary action in Topic Detail; Create Flashcard primary.
- [ ] 04. Dedicated route inherits the current authorized subject/topic.
- [ ] 05. No question-type selector.
- [ ] 06. No manual quantity or coverage configuration.
- [ ] 07. Feature-disabled state leaves manual creation and review intact.
- [ ] 08. Reuse existing navigation, routing and layout; no unrelated redesign.

## B. Upload & extraction (9–18)
- [ ] 09. SI2.1 Centered Editorial, responsive upload card.
- [ ] 10. One PDF, DOCX or PPTX; native file picker and desktop drag/drop.
- [ ] 11. Selected-file preview, replace/remove, disabled Generate until valid.
- [ ] 12. Clear file rules and provider/privacy disclosure before generation.
- [ ] 13. Validate extension, MIME, signature and archive structure server-side.
- [ ] 14. Proposed 4 MB file cap adjusted for full hosting request envelope.
- [ ] 15. Proposed 100-page/slide caps and bounded extracted text for all formats.
- [ ] 16. PDF page, DOCX section/paragraph, PPTX slide evidence.
- [ ] 17. Reject corrupted, encrypted, image-only or unsupported files; no OCR.
- [ ] 18. Secure XML/archive parsing and resource ceilings; no embedded code execution.

## C. Generation & processing (19–31)
- [ ] 19. Server-only provider abstraction; runtime AI separate from coding model.
- [ ] 20. Groq GPT-OSS 120B candidate; verify model, terms and quotas before launch.
- [ ] 21. Normalize/segment meaningful content with bounded tokens.
- [ ] 22. Generate focused question/answer or term/definition flashcards.
- [ ] 23. Preserve meaningful lists and accepted alternatives only as existing schema permits.
- [ ] 24. Validate structured output against existing model and extracted evidence.
- [ ] 25. Reject unsupported, empty and exact duplicate cards; flag potential matches.
- [ ] 26. Treat document content as untrusted; ignore embedded instructions.
- [ ] 27. Maximum 100 drafts proposed; disclose incomplete coverage or skipped sections.
- [ ] 28. SI3.1 actual upload, extraction, generation and validation stages.
- [ ] 29. No fake percentages; prevent parallel jobs and duplicate requests.
- [ ] 30. Cancel safely; reconnect only when real job state exists.
- [ ] 31. Bounded serverless execution, timeouts, rate-limit backoff and truthful retries.

## D. Review, edit & save (32–44)
- [ ] 32. SI4.1 Editorial Review List, clear document summary and source labels.
- [ ] 33. Select all eligible, per-card selection and exact cross-page counts.
- [ ] 34. Ten-per-page proposed pagination; preserve selection and edits.
- [ ] 35. Potential duplicates initially deselected; exact duplicates excluded.
- [ ] 36. SI5.1 existing global edit modal; validation and source excerpt.
- [ ] 37. Remove draft cards and confirm discarding unsaved work.
- [ ] 38. Empty, all-duplicate and partial-generation outcomes are distinct.
- [ ] 39. Save disabled when no eligible selection; explicit approval required.
- [ ] 40. Ownership, validation and duplicate recheck at save; idempotent persistence.
- [ ] 41. Save failure retains draft; reconcile partial writes without duplicates.
- [ ] 42. Existing flashcard schema, review engine, progress and mastery preserved.
- [ ] 43. SI6.1 completion uses confirmed saved/skipped totals and existing toasts.
- [ ] 44. Back to Topic primary; Import Another secondary; update cached library state.

## E. Admin, privacy & quotas (45–54)
- [ ] 45. AI1.1 within existing Admin Settings; admin authorization and audit events.
- [ ] 46. Enable/disable toggle, confirmation and explicit save/discard.
- [ ] 47. Proposed limits: three imports/day, one concurrent, bounded file/card caps.
- [ ] 48. Server hard caps, atomic quota reservations, actual usage reconciliation.
- [ ] 49. Shared provider token budget and separate user/provider reset windows.
- [ ] 50. Real imports, cards, failures and token metrics; stale/unavailable states.
- [ ] 51. Provider/model read-only; secrets never exposed to browser or logs.
- [ ] 52. Temporary raw file processing, minimal draft TTL and privacy disclosure.
- [ ] 53. Disable blocks new jobs; completed valid drafts/manual study remain available.
- [ ] 54. No silent paid fallback, no raw document logging or permanent originals.

## F. Responsive, design & verification (55–64)
- [ ] 55. Approved 60–30–10 palette, Onest, airy white cards and spacing.
- [ ] 56. Existing official hero assets, 280/240/180px geometry, bottom anchoring.
- [ ] 57. Five widths: 1440, 1024, 768, 390, 320; no horizontal overflow.
- [ ] 58. Responsive cards/actions, admin split/stack, long text wrapping.
- [ ] 59. Existing global modal, focus trap/return, keyboard and 44px controls.
- [ ] 60. Semantic status announcements, contrast audit, non-color state cues.
- [ ] 61. Skeleton parity, scrollbar stability, synchronized hero readiness.
- [ ] 62. Strict viewport-entry motion, reduced motion and observer fallback.
- [ ] 63. Latest source inspection, focused regression tests, manual-first QA; no Playwright/server execution.
- [ ] 64. Review provider/deployment limits, source schema and dependencies before code changes; document remaining blockers honestly.
