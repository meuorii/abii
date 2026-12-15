# Enhanced Flashcards V2.3 functional extension

## Authoring and review

Standard cards can use Automatic Choices or store three custom distractors. The Answer remains the canonical correct choice. Choices use NFC and normalized whitespace to check duplicates while preserving case, punctuation and original display text. Each custom choice can be up to 500 characters. The existing 120-character standalone answer limit still applies to Identification and True or False, and AI-generated Standard answers still use the existing 120-character limit.

Custom cards default to Multiple Choice. An author can explicitly confirm Identification or True or False when the question independently makes sense. The shared compatibility check rejects common choice references and incomplete standalone constructions. It cannot establish semantic correctness or detect every equivalent paraphrase. True or False excludes custom distractors that differ from the correct answer only by case or whitespace. Enumeration uses its current builders and requires no new metadata. Legacy cards retain automatic behavior when choice and review fields are absent.

The existing builder validates owned cards before counting and constructing questions. Mixed Review uses the existing per-card union. Multiple Choice shuffles the saved distractors and canonical answer into the existing session snapshot and grades by index. Identification does not send distractors. For True or False a stored distractor can become a false proposal. Malformed stored choices are ineligible. Saving a choice-only edit retains existing history. Existing material-edit rules still apply when changing Question, Answer or card type.

Custom-choice Hints stay in authoring and review drafts. Their authored rationales appear only in graded server results, including restored or completed attempts. Legacy cards retain the existing learner-triggered Hint and Explanation behavior. No new pre-answer guidance was added. Existing public options and proposed answers are necessarily visible, but the active payload excludes the answer identity, distractor metadata and custom rationale.

## Import and generation

Structured imports recognize these compatible single-line records in one batch.

- Standard with `[Question] [Answer] [Hint] [Explanation]`.
- Enumeration with `[ENUMERATION]` at the start of Question and semicolon-separated items.
- Custom Standard with `[A] [B] [C] [D]` between Question and Answer. Answer must match exactly one choice after whitespace and Unicode normalization.
- Standard or custom with optional `[Review] MC, ID, TF` between Answer and Hint. Use only compatible tokens. A custom record must include MC when Review is present.

Classic and Enhanced TSV retain their original formats. The prompt modal combines two independent choices for generation mode and coverage. Smart Import offers Exam-Style Practice as an opt-in on the existing document workflow. Its structured JSON adds distractors and format metadata only in Exam mode. The original answer and excerpt checks still apply. Comprehensive Topic Coverage is available through the external prompt. The provider remains within upload grounding, existing request and quota limits and the draft approval process. Rejected rows remain visible through parser errors or Smart Import skip counts and warnings. Selected draft approval includes choice configuration so a changed approval cannot reuse an in-progress save. Duplicate identity remains question and answer based.

## Manual acceptance

1. Create automatic and custom Standard cards. Try editing the answer and choices, toggling modes, switching to Enumeration, and selecting standalone formats on an option-dependent question. Check focus and field errors.
2. Copy all four generation and coverage combinations. Include Hint and Explanation toggles and clipboard fallback. Review the resulting output for relevance, plausible alternatives and source fidelity.
3. Paste a mixed Structured batch with Standard, Enumeration, Custom Choices and explicit review restrictions. Exercise malformed options, duplicate answers, TSV, Classic, draft edits, correct-answer Details and approval retry.
4. Verify Smart Import with authorized PDF, DOCX and PPTX fixtures. Check consent, provenance, skip reporting, quotas and the existing save workflow.
5. Review custom cards in Multiple Choice, Identification, True or False and Mixed. Resume a shuffled attempt, grade correct and incorrect choices, confirm the rationale appears after grading, then inspect adaptive rounds, mastery and history. Confirm legacy cards and existing daily Hint behavior.
6. Inspect 1440, 1024, 768, 390 and 320px with long choices, keyboard, touch, and reduced motion. Check the manual editor, prompt and draft modals, quiz, skeletons and loading transitions.

## Changed files

- `app/api/data/export/route.ts`
- `app/api/subjects/[subjectId]/flashcards/[flashcardId]/route.ts`
- `app/api/subjects/[subjectId]/flashcards/route.ts`
- `app/api/subjects/[subjectId]/topics/[topicId]/import/route.ts`
- `components/review/quiz-completion.tsx`
- `components/review/quiz-session.tsx`
- `components/subjects/flashcard-details-content.tsx`
- `components/subjects/flashcard-editor-page.tsx`
- `components/subjects/flashcard-editor.tsx`
- `components/subjects/import/client.ts`
- `components/subjects/import/edit.tsx`
- `components/subjects/import/paste-editor.tsx`
- `components/subjects/import/smart-import.tsx`
- `components/subjects/import/upload.tsx`
- `components/subjects/workspace-skeleton.tsx`
- `lib/quiz/builder.ts`
- `lib/quiz/service.ts`
- `lib/quiz/types.ts`
- `lib/smart-import/cards.ts`
- `lib/smart-import/contract.ts`
- `lib/smart-import/generate.ts`
- `lib/smart-import/generation-policy.ts`
- `lib/smart-import/paste-parser.ts`
- `lib/smart-import/provider.ts`
- `lib/smart-import/save.ts`
- `lib/smart-import/structured-prompt.ts`
- `lib/smart-import/structured-record.ts`
- `lib/subjects/flashcard-draft.ts`
- `lib/subjects/workspace-data.ts`
- `lib/subjects/workspace.ts`
- `models/Flashcard.ts`
- `models/QuizSession.ts`
- `scripts/enhanced-flashcards.test.ts`
- `scripts/smart-import.test.ts`
- `components/subjects/flashcard-choices-fields.tsx`
- `lib/subjects/flashcard-choices.ts`
- `scripts/custom-choices.test.ts`
- `docs/enhanced-flashcards-custom-choices.md`
