# Abii Subjects V3.6 Spacious Editorial Grid

V3.6 is approved and implemented for My Subjects Folders and Subjects, Subject Folder Detail, and Subject Detail Topics. The [approved SVGs](wireframes/learner-v3/subjects-v3.6/README.md) remain the visual reference. The existing V3 architecture remains in use for heroes, navigation, Flashcard Studio, authoring, management dialogs, and data access.

## Collection and card contracts

| Available workspace | Folders and Topics | Subjects | Gap |
| --- | --- | --- | --- |
| Below 22rem | 1 | 1 | 12px |
| 22rem to below 34rem | 2 | 1 | 12px |
| 34rem to below 56rem | 2 | 2 | 20px |
| 56rem to below 69rem | 3 | 3 | 24px |
| 69rem and above | 4 | 4 | 24px |

The grid uses explicit equal tracks across the full available width. Sparse collections occupy the same tracks as complete rows. At 1320px the four cards are 312px wide. Desktop cards use a preferred 380px minimum height, 24px padding and corners, 48px primary actions, and 44px options. Tablet uses 20px padding and a 350px minimum. Mobile uses 12–16px padding and content-driven height above smaller minimums. Titles use semibold Onest at 26px for desktop folders and 23px for desktop subjects and topics.

- **FC1.5** uses a pink back, two overlapping papers, and a solid blush stepped pocket. Previously, absolutely positioned papers could paint above the in-flow pocket. `FolderCardFrame` isolates the card and paints the papers at layer 0, the opaque pocket at layer 10, the full-card link at layer 20, and content and the independent options control at layer 30. The art keeps its full paper dimensions and both bottom edges lie inside the opaque pocket at each geometry tier. Only the decorative artwork container clips. The loading card uses the same frame and pocket.
- **SC1.5** keeps the circular book, folder context, title, inline topic and flashcard counts, and the Study materials / Subject footer. The content wraps and the footer stays anchored.
- **TC2.7** shares its deck panel and options position with its skeleton. The desktop panel is 144px high, the desktop numerical count is 28px semibold, and the count and Open Topic stay on the same row on mobile.

The shared material page size is eight. Flashcard rows keep ten. The existing pagination continues to filter and sort before slicing, retain independent collection state, reset pages on criteria changes, and clamp on mutations. Skeletons use the same geometry and the same page-size constants. The existing initial readiness gate, viewport-entry animation, 120ms stagger, 240ms cap, focus reveal, and reduced-motion handling were retained.

## Changed files

- `components/subjects/workspace-layout.ts`, `workspace-card-frames.tsx`, `workspace-cards.tsx`, and `workspace-skeleton.tsx`
- `lib/subjects/workspace.ts` and `scripts/subjects-v3.test.mjs`
- `AGENTS.md`, `docs/design-system.md`, and `docs/subjects-v3-implementation.md`
- V3.6 reference `README.md` and `manifest.json` approval status, and this implementation record

## Static validation

```powershell
npm run typecheck
.\node_modules\.bin\eslint.cmd --max-warnings 0 components/subjects/workspace-card-frames.tsx components/subjects/workspace-cards.tsx components/subjects/workspace-layout.ts components/subjects/workspace-skeleton.tsx lib/subjects/workspace.ts scripts/subjects-v3.test.mjs
node --conditions=react-server --import ./scripts/register-typescript.mjs --test scripts/subjects-v3.test.mjs scripts/skeleton-system.test.ts scripts/learner-style-compliance.test.ts
git diff --check
```

The isolated run passed 36 tests. The tests check fixed tracks at the reference widths, shared card and skeleton geometry, and the calculated position of each rotated paper bottom relative to the opaque pocket. An in-memory Tailwind compilation check confirmed the emitted grid, range-query, sizing, radius, and opaque-fill utilities. These checks verify source and generated CSS contracts.

## Manual verification pending

Use synthetic collections at **320px, 390px, 768px, 1024px, 1440px, and a wider desktop**. Observe the usable workspace width with the learner shell present.

- Confirm wide four-column rows align with the hero, tabs, toolbar, and pagination. Check the narrower three-column and tablet two-column layouts, adaptive mobile Folders and Topics, and single-column mobile Subjects.
- Compare one- and two-item collections with an eight-item page. Verify equal widths, aligned footers, truthful counts, and page clamping after a mutation.
- Try long and unbroken folder, subject, and topic names with text scaling. Verify spacing, wrapping, the horizontal Topic footer, and unclipped menus.
- Inspect both folder-paper bottoms and corners in loaded cards and skeletons at each width. Verify the blush pocket fully conceals them and folder navigation stays independent of the options control.
- Throttle loading to compare skeleton and content geometry and coordinated hero/content reveal. Check keyboard navigation, focus reveal, viewport-entry motion, and reduced motion.

The approved white-on-pink button has approximately 2.60:1 text contrast. No browser or pixel-level verification was performed.

## V3.7.1 Borderless cards and soft elevation

V3.7.1 is approved for the existing Folder, Subject, and Topic cards. It keeps the V3.6 grid, content, spacing, and 8–8–8–10 pagination. Live cards and skeletons share the borderless surface. Internal dividers and keyboard focus indicators remain visible.

- Fine-pointer hover lifts cards 4px over 240ms and adds a warm shadow over 260ms. Pressed navigation lowers the lift to 1px and reduces the shadow. Folder activation scales the card to 0.985. Open Subject and Open Topic scale their links to 0.96 over 130ms.
- The Folder's front paper rises approximately 9px on desktop and its rear paper rises approximately 6px. They spread apart and rotate in opposing directions over 360ms. Both shapes extend beneath the opaque pocket throughout the motion. Only the decorated art clips, so the independent menu can extend outside the card.
- The Subject book rotates −9 degrees and scales to 1.07 over 340ms while its circular blush surface deepens. The Topic illustrations fan apart over 360ms.
- A stationary pointer region inside each existing reveal wrapper tracks real mouse and hovering-pen input. Touch clears the hover state and keeps native press feedback. Reduced motion retains immediate shadow or color feedback with decorative transforms and transitions removed. Skeletons omit the interaction classes.

Updated `components/subjects/workspace-cards.tsx`, `workspace-card-frames.tsx`, `workspace-layout.ts`, `study-library.tsx`, `subject-folders-overview.tsx`, and `topics-section.tsx`. The skeleton inherits the surface change through `workspace-layout.ts`. Regression coverage lives in `scripts/subjects-v3.test.mjs`.

TypeScript without emit, scoped ESLint with zero warnings, all 39 isolated regressions, and `git diff --check` passed. The regressions inspect generated Tailwind selectors and bound the moving paper bottoms at each card tier. Browser verification remains pending.

### V3.7.1 manual checks pending

- On desktop, inspect hover and press on all three card families. Check pointer entry at card edges, paper concealment throughout the transition, and shadows beside neighboring cards.
- On a touch device and a hybrid device, tap the Folder, both primary actions, and each options control. Check immediate feedback, no lingering card hover, native navigation, and menu positioning.
- With reduced motion enabled, verify immediate visual feedback and visible keyboard focus. Compare loading and loaded cards at a narrow mobile width and a four-column desktop width. Verify the reveal timing and horizontal Topic footer.
