
# Abii Learner V3 Subjects workspace

V3.6 supersedes this record's card geometry, grid density, material page sizes, and collection skeletons. [V3.6 implementation and verification](subjects-v3.6-implementation.md)

The authenticated application implements the approved Minimal Subjects Workspace. The library organizes materials, Review handles practice, and Progress handles analysis. The approved SVGs remain the visual targets. The implementation uses the existing Onest typography, learner palette, official mascot PNGs, and lightweight card geometry.

## Routes and ownership

| Route | Workspace |
| --- | --- |
| `/subjects` | Folders and all owned Subjects, with independent controls |
| `/subjects/folders/[folderId]` | Owned Subject Folder, or the existing `unfiled` view |
| `/subjects/[subjectId]` | Direct Topics and All Flashcards |
| `/subjects/[subjectId]/topics/[topicId]` | Topic flashcards and the scoped Review setup link |
| `/subjects/[subjectId]/flashcards/new` | Create Flashcard, optional owned `topicId` context |
| `/subjects/[subjectId]/flashcards/[flashcardId]/edit` | Edit Flashcard, optional matching owned `topicId` context |
| `/subjects/[subjectId]/folders/[folderId]` | Authenticated, ownership-checked redirect to the parent's Topics tab |

Data access remains scoped to the signed-in owner. Topic Folder assignments are deliberately preserved in storage. The topic service returns all topics within the subject when its folder argument is omitted. Topic forms omit that field, so PATCH leaves existing assignments intact and POST creates an unassigned topic at the service's existing position. The implementation performs no migration or bulk cleanup.

The editor calls the existing POST and PATCH endpoints. Subject-origin editing can move a card to a valid topic. Topic-origin editing requires the card to match the locked topic. The handlers retain their existing rules for resetting mastery when material changes and preserving it on eligible non-material edits. The editor reuses the original answer text when an existing enumeration's displayed items stay the same, including legacy separators.

## Files changed

- `app/(authenticated)/subjects/` — updated the five existing page modules, removed the obsolete Topic Folder loader, added shared error and not-found boundaries, and added `[subjectId]/flashcards/loading.tsx`, `new/page.tsx`, and `[flashcardId]/edit/page.tsx` under the flashcards segment.
- `components/subjects/` — added `study-library.tsx`, `subject-actions.tsx`, `workspace-cards.tsx`, `workspace-controls.tsx`, `workspace-frame.tsx`, `workspace-layout.ts`, `workspace-skeleton.tsx`, `flashcard-editor-page.tsx`, and `flashcard-editor.tsx`. Updated `subjects-client.tsx`, `subject-folders-overview.tsx`, `subject-folder-create-modal.tsx`, `subject-detail-client.tsx`, `topics-section.tsx`, `topic-detail-client.tsx`, `flashcard-studio-rows.tsx`, and `transfer-location.tsx`. Removed `folder-add-topic-button.tsx`, `folder-overview.tsx`, `study-statistics.tsx`, and `flashcard-editor-modal.tsx`.
- `components/ui/` — updated `abii-page-hero.tsx`, `main-page-skeletons.tsx`, `page-loading-skeleton.tsx`, `study-page-skeletons.tsx`, and `paginated-collection.tsx`. Added the shared pure `pagination-window.ts` calculation.
- `lib/subjects/` — added `workspace.ts`, `workspace-data.ts`, and `flashcard-draft.ts`. Removed the preferred-layout picker from `components/settings/settings-client.tsx` and its geometry from the Settings skeleton.
- `scripts/subjects-v3.test.mjs` and `scripts/skeleton-system.test.ts` — isolated V3 behavior and structural coverage.
- `AGENTS.md`, `docs/design-system.md`, `components/subjects/README.md`, and this implementation record.

## Approved requirement coverage

The table groups the approved prompt and addendum into 42 implementation checks.

| # | Requirement | Implementation |
| --- | --- | --- |
| 1 | Reference package | S1.1, FC1, SC1, TC2.2, H2.2, and FE3-C1.1 were implemented in the routes and components below. The approved drawings remain intact. |
| 2 | Brand and typography | The learner theme supplies the existing canvas, blush, pink, white, ink, and border tokens. Onest and approved branded button variants are retained. |
| 3 | Learner shell | Subjects continues inside the authenticated shell and uses its existing navigation and main scroll root. |
| 4 | Information hierarchy | Subject Folders remain optional. Subject → Topic → Flashcards is the direct learning-material hierarchy. |
| 5 | Library tabs | Folders and Subjects use underline tabs with arrow, Home, and End keyboard navigation. First visits choose Folders when present. |
| 6 | Folders controls | Folder search, Name A–Z/Z–A, and New Folder are scoped to the Folders tab. |
| 7 | All Subjects controls | All owned subjects are available. Search, sorting, All Folders, and No folder run before slicing. |
| 8 | FC1 | Pink back, layered paper, blush tab pocket, real subject count, whole-card link, and bottom-right management disclosure. |
| 9 | SC1 | White surface, circular book, folder context, wrapping title, topic and card counts, divider, and one Open Subject action. |
| 10 | Subject Folder details | Owned folder name, shared breadcrumbs, Subjects collection, preselected folder when creating, and legacy unfiled compatibility. |
| 11 | Subject workspace | Topics and All Flashcards underline tabs replace the old overview, reminders, local analytics, and settings. |
| 12 | Study actions | Outline links use the existing Review setup scopes and eligibility rules. A subject with zero cards has a disabled study action. |
| 13 | Direct topics | The topic service is called without a folder argument. The Topics panel renders one card for each owned topic. |
| 14 | TC2.2 | Deck artwork, topic name, a separate overflow disclosure, and a count/action footer that remains horizontal. |
| 15 | Topic search and order | Search and lesson-position ordering use deterministic ID ties. Name A–Z is also available. |
| 16 | Legacy Topic Folder data | Create/Edit Topic omit the folder field. Existing topic associations and all study records stay stored. |
| 17 | Legacy Topic Folder URLs | Authenticate and verify the subject and actual folder relationship before redirecting to Topics. The legacy unfiled alias checks subject ownership. |
| 18 | Subject flashcard toolbar | Search, All Topics including legacy unassigned material, and All Types precede the existing studio rows. |
| 19 | Topic Detail | Breadcrumbs use actual Subject Folder ancestry. Study Topic uses the owned subject/topic pair. |
| 20 | Editorial flashcard rows | One row per card, 44px View/Edit/Delete controls, blush answers, inline enumeration previews, and subject-only topic captions. |
| 21 | Contextual heroes | Six copy templates use owned names and the official Subjects mascot in the shared hero. The unfiled folder receives grammatical copy. |
| 22 | Responsive heroes | Hero heights use 180/240/280px minimums, mobile clamp typography, wrapping, and side-by-side mascot geometry based on alpha bounds. |
| 23 | Responsive collections | Container widths drive 3/2/1 or adaptive mobile 2/1 layouts. The topic footer stays horizontal and toolbars wrap. |
| 24 | Legacy Settings preference | Only the Grid/List control and its placeholder were removed. The saved field and Settings API remain compatible. |
| 25 | Global pagination | The shared components render actual page counts and Previous/Next controls at 6/6/6/10. One-page collections hide pagination. |
| 26 | Collection state | Independent scoped state keeps tab, search, sorting, filtering, and page across in-tab route navigation. Criteria reset the page and mutations clamp it. |
| 27 | Page navigation scroll | Intentional pagination scrolls the learner main to the collection toolbar. |
| 28 | Dedicated authoring routes | Create and Edit share the editor implementation and validate ownership and topic/card relationships. |
| 29 | Seamless writing canvas | One border and two equal wide columns with a vertical divider. Constrained layouts stack across a horizontal divider. |
| 30 | Type and assignment | Accessible Standard and Enumeration radios retain separate drafts. Topic-origin routes lock assignment. Subject-origin routes let the learner select or move. |
| 31 | Editor constraints | Required question and answer, existing character limits, shared enumeration parsing, and minimum, maximum, unique, and combined-length checks. |
| 32 | Optional hint | Hidden initially for a new card, visible for a populated existing hint, and preserved when collapsed. |
| 33 | Editor save lifecycle | Inline errors and focus, pending submit, duplicate-submit guard, failure draft retention, toasts, and achievement/notification synchronization. |
| 34 | Editor return and discard | Return URLs are constructed from owned IDs. Controlled navigation and supported full-document exits protect the draft. |
| 35 | Mastery and history | The editor uses the existing mutation handlers and preserves the raw legacy enumeration answer when its displayed items are unchanged. |
| 36 | Editorial management dialogs | Folder, subject, topic and flashcard management use the existing modal infrastructure and official action-specific assets. |
| 37 | Destructive safeguards | Populated Topic deletion requires a valid destination. Folder, subject, and flashcard deletion use their existing API semantics. |
| 38 | Empty, unavailable, and pending states | Confirmed empty and filtered results have separate copy. Route failures offer retry, invalid resources use not-found, and saving is announced. |
| 39 | Skeleton geometry | Shared route loading covers the collection families and studio. Known counts limit placeholders after server data resolves. |
| 40 | Readiness and motion | Settled server data and a bounded artwork gate coordinate the hero and content reveal. Existing viewport motion, focus reveal, and reduced-motion fallback are reused. |
| 41 | Backend and global functions | The routes read owned data without fetching subject mastery. Existing Review, Progress, Dashboard, settings, API handlers, and models keep their contracts. |
| 42 | Verification and handoff | The static checks and mocked regression results below are separate from the manual browser checklist. |

## Static validation

- `npm run typecheck` ran the existing `tsc --noEmit` script and passed.
- Scoped ESLint ran with zero warnings on changed TypeScript and JavaScript source and the learner style regression.
- All 33 isolated tests passed. The tests covered actual topic-service and legacy-route code with module mocks, pure validation and pagination, and structural, styling, readiness and motion contracts.
- An in-memory Tailwind compiler check verified the container queries, both divider axes, fluid hero sizing, editor field sizing, and open-menu stacking rule.
- `git diff --check` passed. Git reported LF-to-CRLF normalization notices. The final source and diff review checked the change set.

```powershell
npm run typecheck
$source = @(git -c core.safecrlf=false diff --name-only --diff-filter=ACM) + @(git ls-files --others --exclude-standard)
$scope = @($source | Where-Object { $_ -match '\.(tsx?|mjs)$' }) + @('scripts/learner-style-compliance.test.ts')
& .\node_modules\.bin\eslint.cmd --max-warnings 0 -- $scope
node --conditions=react-server --import ./scripts/register-typescript.mjs --test scripts/subjects-v3.test.mjs scripts/skeleton-system.test.ts scripts/learner-style-compliance.test.ts
git diff --check
```

The approved white text on `#F8769C` primary buttons has approximately 2.60:1 contrast, below WCAG AA text thresholds. The approved pink and white appearance is retained. Draft protection covers Cancel, controlled same-tab navigation and browser-supported full-document exits. Native same-document history navigation and mobile process termination can bypass an exit prompt.

## Manual verification pending

Use synthetic accounts and records. Check **320px, 390–412px, 768px, 1024px, 1440px, and a wider desktop** with the shell in its supported states.

- Verify hero text and the official mascot stay side by side. Try 100-character folder, subject, and topic names and increased browser zoom.
- Check underline tabs and wrapping toolbars. Confirm FC1, SC1 and TC2.2 row alignment, independent overflow controls, and the horizontal topic footer at two-column and one-column mobile widths.
- Confirm real item counts, six- and ten-item limits, one-page footer hiding, filter reset, page clamping, and scroll back to the collection toolbar.
- Create and edit Standard and Enumeration cards from both origins. Verify topic selection or lock, type-switch drafts, the persistent Front/Back divider, hints, and horizontal actions.
- Exercise validation focus, pending/error/retry states, draft retention, hint-only saves, and discard confirmation. Verify the return tab, search, filters, and page.
- Exercise View, Rename, Move, and Delete dialogs, keyboard focus trapping and restoration, and the required destination for populated topics. Check an owned legacy Topic Folder URL and invalid/foreign URLs in synthetic accounts.
- Throttle the official mascot request to check skeleton alignment and synchronized initial reveal, including failed artwork. Check localized tab/filter updates, reduced motion, focus reveal, and main-region scroll ownership.

Browser, server, database, production-build, screenshot, and deployment checks were excluded from this implementation run. The older V2 browser specs and screenshots still describe their historical surfaces and were outside this static validation.
