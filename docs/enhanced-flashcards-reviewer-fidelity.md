# Enhanced Flashcards V2.3.1 — Reviewer fidelity

Exam-Style Practice previously inherited the definition-first rule and Standard examples. Standard and Enumeration explanations also passed through the pre-answer leak detector. Shared universal rules now compose with one construction strategy and a distinct coverage rule. Hint validation remains answer-safe. Explanation validation checks text, length and placeholder content. New and legacy quiz snapshots send the authored rationale only in a saved grade.

Quiz Hint delivery is disabled for all renderers. The previous route returns a private 410 response for cached clients. Hints remain available while authoring and reviewing drafts. Existing database fields remain compatible. The quiz retains its existing correctness panel, reading pause, persistent buttons and progression. Owner-scoped flashcard authoring and data export still expose the learner's own card content.

## Representative prompt excerpts

| Combination | Construction and coverage excerpts |
| --- | --- |
| Standard + Study Materials Only | “Use question-first, answer-second active recall.” “Use supplied materials as the authoritative source.” |
| Standard + Comprehensive | “For definitions and terminology, put the description in the question and ask for the term.” “You may use well-established facts about the requested topic beyond supplied references.” |
| Exam + Study Materials Only | “Unless the learner explicitly requests style-reference-only use, preserve every valid in-scope original before writing new questions.” “New scenarios may test supported objectives.” |
| Exam + Comprehensive | “Match these patterns in new applications that fill gaps.” “Verify uncertain facts using reliable available references.” |

Exam mode preserves wording, errors, sequence and option order in the **external import record**. The existing storage still keeps the correct answer separately from three distractors and the quiz shuffles options. The prompt asks for unresolved items outside the import block. Smart Import keeps its JSON schema, passage reference, exact excerpt, verbatim answer check, quota and token ceiling. It can preserve only items that survive extraction and satisfy that evidence contract. Neither path promises copies of original reviewer items that are ambiguous, unsafe to shuffle or impossible to represent faithfully.

## Functions of Noun acceptance example

Manually constructed example for a hypothetical reviewer. The example was written by hand for manual acceptance. The first line represents a supplied question and the second illustrates a new application.

```text
[Question] The board appointed Ana secretary. Which word names Ana’s new role? [A] board [B] appointed [C] Ana [D] secretary [Answer] secretary [Review] MC [Hint] Look at what changed for Ana. [Explanation] Secretary names the role Ana received.
[Question] At the records office, the clerk gave Luis a form. Which word names the recipient? [A] clerk [B] Luis [C] form [D] office [Answer] Luis [Review] MC [Hint] Look for the person who received something. [Explanation] Luis received the form, so Luis is the indirect object.
```

## Manual acceptance

1. Copy the four mode and coverage combinations. Check both support toggles and the existing clipboard fallback.
2. Give the external AI a short reviewer image with an intentionally flawed choice and an unreadable item. Compare valid extracted questions, wording, option order and sequence against the reviewer. Verify that the unreadable item appears outside the code block.
3. Check that new records test distinct applications in the observed style. Repeat with a non-language reviewer and with lesson-only material. Compare source-only and comprehensive coverage.
4. Paste the record block alone. Verify legacy formats and review restrictions. Save a Standard, Enumeration and Custom Choices card with an answer-naming explanation.
5. Inspect pre-answer response bodies, then grade and resume each renderer. Confirm the rationale appears after grading and in completion. Check the reading pause and manual continuation.
6. With approved live provider access, sample Smart Import extraction, verbatim grounding and skipped count behavior. Compare actual results with the uploaded material.

Browser behavior, live AI quality and live database operation remain pending. Deterministic fixtures verify prompt composition, evidence gates and public payloads. They cannot prove verbatim extraction or educational quality from a reviewer photo.
