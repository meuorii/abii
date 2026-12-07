
# Subjects workspace

The authenticated Subjects routes use `WorkspaceFrame` for contextual heroes, artwork readiness, and coordinated viewport-entry motion. `StudyLibrary`, `SubjectDetailClient`, `TopicsSection`, and `FlashcardCollection` render the owned collections and reuse `PaginatedCollection`. The library renders all subjects, including subjects with and without a Subject Folder.

`FlashcardEditorPage` resolves owned subject, topic, and card context for both authoring routes. `FlashcardEditor` validates the draft through `lib/subjects/flashcard-draft.ts` and submits through the existing flashcard API. View and Delete continue to use editorial modal dialogs and the existing flashcard rows.

Legacy Topic Folder paths redirect to the parent Topics tab after ownership checks. Topic forms omit the legacy folder field, which preserves existing assignments on edit and creates new topics without a folder.

[Implementation, validation, and manual checklist](../../docs/subjects-v3-implementation.md)
