# Flashcard Studio bulk deletion V1.1

Topic Detail places the outline **Delete All** button in the former Study Topic slot. Subject Detail puts **Delete All Flashcards** in Options when All Flashcards is selected. The shared editorial confirmation displays the scope, names and server count. The learner must type `DELETE`. Search, filters and pending library mutations disable entry. Topic Review Setup remains available through the Review workflow.

## Server contract

`GET /api/subjects/[subjectId]/flashcards/bulk-delete` returns a private preview. Add `?topicId=...` to restrict both preview and deletion to a topic. The server reads the verified account, owned subject and, when supplied, the owned topic inside that subject. The preview contains the subject name, topic name if applicable, count, expiration and a five-minute confirmation signed with the existing auth secret. Normalized filters and pagination are presentation concerns. The endpoint accepts a full subject or one explicit topic.

`DELETE` on the same URL requires a trusted origin and the confirmation with the literal word `DELETE`. The signature binds the account, scope, names and ordered card snapshot. A changed count, replaced card with the same count, card edit, topic transfer or changed name requires a fresh preview. No new collection, persistent token or index is needed.

The transaction takes the existing subject revision lock used by creation, imports and topic transfers. It rechecks the snapshot, deletes confirmed IDs in bounded batches, removes their review records and removes active quiz sessions that reference those IDs. No flashcard type is excluded. Completed sessions and achievement history remain. An error in cleanup rolls back the transaction. Standalone MongoDB fails closed. The successful response reports the committed count and invalidates library and study paths.

As with the existing single-card flow, quiz sessions already present and affected in the transaction are cleaned up. A concurrently starting quiz uses the existing session creation path and is outside the bulk-delete transaction. An interrupted response can leave the client uncertain about commit, so refresh the collection and fetch a new preview before repeating an operation.

## Files

- `components/subjects/topic-detail-client.tsx`, `subject-detail-client.tsx`, `subject-actions.tsx` and `workspace-controls.tsx` share collection guards and expose the scoped toolbar and menu actions.
- `components/subjects/delete-all-flashcards-dialog.tsx` handles preview, typed approval, stale recovery and pending state using the shared editorial modal.
- `app/api/subjects/[subjectId]/flashcards/bulk-delete/route.ts` enforces the HTTP contract. `lib/subjects/bulk-delete.ts` owns snapshots and transactional cleanup.
- `scripts/flashcard-bulk-delete.test.ts` exercises the server behavior with mocked persistence. `scripts/flashcard-bulk-delete-ui.test.ts` checks toolbar, responsive structure and confirmation guards. Existing browser specifications track the new toolbar contract for authorized future runs.

## Validation

All 56 targeted regression checks passed. TypeScript, ESLint on the changed source and tests, and `git diff --check` passed. Browser acceptance and MongoDB transaction behavior on a live replica set remain unverified.

## Manual acceptance

Use an authorized environment with synthetic accounts. At 1440, 1024, 768, 390 and 320px, compare toolbar order, wrapping and skeleton geometry. Confirm menu availability on All Flashcards, disabled behavior under search and filters, keyboard focus return, Cancel, and exact confirmation. Use more than ten cards with both card types and two topics. Verify stale confirmation after a second-tab edit, scoped cleanup, completed history, refreshed counts, the empty state and the toast. Repeat with transactions unavailable. Check the existing Review Setup topic selector and the manual, paste and file creation paths.
