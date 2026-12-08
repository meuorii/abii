# Abii learner implementation guidance

## Design references

Before learner interface work, read `docs/design-system.md`, `docs/wireframes/learner-v2/README.md`, and `docs/wireframes/learner-v2/manifest.json`. Inspect only the relevant SVGs for the current phase. Treat approved wireframes as authoritative subject to the latest user requirements. Change application source, not references as a substitute for implementation.

## Subjects V3.6

Use the approved [V3.6 collection references](docs/wireframes/learner-v3/subjects-v3.6/README.md) and [V3.6 implementation record](docs/subjects-v3.6-implementation.md) for card geometry, typography, grid tracks, pagination, and skeletons. Use the [V3 references](docs/wireframes/learner-v3/subjects/README.md) for the rest of the workspace. The historical V2 Subjects layouts, page limits, Topic Folder UI, and flashcard editor dialogs are superseded.

- My Subjects uses Folders and Subjects tabs. Subject Detail uses Topics and All Flashcards. Render up to eight folders, subjects, or topics per page and ten full-width flashcard rows per page using global learner pagination.
- FC1.5, SC1.5, and TC2.7 share full-width, fixed-count, equal grid tracks with four columns at wide workspace widths. Use a preferred 380px desktop minimum height, 24px padding/gaps/radius, semibold titles, inline Subject metadata, and a horizontal Topic footer.
- Keep both folder papers behind the fully opaque stepped foreground pocket in the loaded card and skeleton. Keep interactive controls outside decorative clipping and reuse card geometry in skeletons.
- V3.7.1 removes the outer card borders and adds soft elevation and artwork responses on fine-pointer hover. The Folder link and the Open Subject/Open Topic links own their press feedback. Keep touch and reduced-motion feedback immediate, skeletons noninteractive, and interaction transforms inside the existing viewport-entry wrapper. [V3.7.1 interaction contract](docs/subjects-v3.6-implementation.md#v371-borderless-cards-and-soft-elevation)
- Keep Subject Folders optional and show every owned topic directly in its subject. Legacy Topic Folder URLs require an owned subject and folder before redirecting. Preserve stored folder metadata, all IDs, and study history.
- Use the shared contextual hero and official Subjects mascot, editorial collection cards and management dialogs, and dedicated Create/Edit Flashcard routes. Keep one divided writing canvas at every width and a horizontal topic-card footer.
- The contextual Subjects hero uses the approved fluid mobile type scale and keeps the official mascot beside the copy. Retain the shared tablet and desktop typography and minimum heights.
- The V3 implementation handoff uses static validation and isolated tests. The user reserved browser, server, database, build, and deployment execution for separate approval. The V2 browser instructions below are historical for this handoff.

## Implementation rules

- Follow the approved 60–30–10 learner design direction and brand-based action styling, including destructive confirmations.
- Preserve existing animation behavior, backend contracts, functionality, and security safeguards.
- Preserve official mascot and badge assets, responsive layout, skeleton parity, accessibility, and scroll ownership.
- Keep learner, Admin, and public interface styling isolated.
- Use Tailwind CSS v4 semantic utilities for ordinary authenticated learner component presentation. Keep layout, spacing, typography, color, responsive states, and interaction states in complete static TSX class strings; avoid component CSS selectors, style modules, `@apply`, and static inline styles. Use runtime inline values only for geometry or values derived from application data.
- Keep `app/globals.css` limited to centralized tokens and theme mappings, base behavior, protected motion/reduced-motion rules, and justified technical exceptions. Preserve the learner theme boundaries and do not globally remap legacy aliases to conceal incorrect component usage.
- Learner wordmarks, active navigation labels/icons, and avatar fallback initials use `text-primary` (`#F8769C`); active navigation backgrounds use `bg-secondary-surface`. Inactive navigation uses `text-muted`.
- Use `components/ui/learner-stat-card.tsx` for authenticated learner statistic cards. Follow the branded Option B header (icon and label on one aligned row, value beneath), shared dimensions and typography, semantic status colors, and matching `LearnerStatCardSkeleton`; keep compact cards for constrained summary areas. Use equal responsive grid tracks and preserve wrapping rather than introducing per-card offsets.
- Use `components/ui/learner-pagination.tsx` for authenticated learner page navigation. Keep its controlled presentation as an editorial footer with page details left and equal Previous/Next controls right; pair it with `LearnerPaginationSkeleton`. Consumers own their data, cursor history, page size, and mutation behavior. Do not invent totals. Notifications keeps its own server-cursor six-item contract. Subjects V3 uses the local limits above.
- All authenticated learner hero sections must use a solid #FFE8EF background and contain only informational text and the official Abii mascot. Action buttons, decorative header icons, icon containers, gradients, decorative shapes, and graphical progress widgets must remain outside the hero.
- Standard learner hero dimensions are 180px mobile, 240px tablet, and 280px desktop minimum height, with 16/20px radius and 16/24/32px padding. Use the shared hero component and allow content to expand when needed.
- Keep learner hero headings identical across routes: Onest 40/32/24px desktop/tablet/mobile, weight 700, line-height 1.15/1.15/1.2, and tracking -0.03em/-0.025em/-0.02em. Eyebrows are 14/14/12px at weight 500; descriptions are 16/14/13px at weight 400 and line-height 1.5. Size official mascot artwork by visible alpha bounds, anchored bottom-right with 12/24/32px inset; constrain its width to avoid copy overlap.
- Reuse the root Playwright Test configuration for every subsequent V2 phase. Add targeted E2E regressions for changed learner routes and shared components, and keep verified browser screenshots for meaningful visual changes.
- Run Playwright against the isolated synthetic fixtures in `tests/e2e/fixtures/`. Do not reuse an arbitrary development server, `.env.local` database credentials, or real learner/Admin accounts.
- Observe real animation and reduced-motion behavior in browser checks. Do not disable animations or alter protected motion definitions to make assertions pass.
- Do not deploy without explicit approval, run destructive tests against real user data, or modify approved references without explicit authorization.

## Phase 08A learner refinements

- Keep the expanded learner sidebar tagline on one readable line across the brand section; preserve compact and mobile behavior.
- Dashboard My Subjects uses full-width clickable editorial subject rows with the existing mastery progress component and four-item preview.
- Reuse `components/ui/paginated-collection.tsx` with `LearnerPagination` for locally loaded collections. Filter and sort the complete collection first, slice only for rendering, hide pagination for a single page, and clamp the visible page after mutations. Keep independently paginated nested topic folders mounted while collapsed so their page state survives reopening.
- Approved local page limits: subject collection folders 3; unfiled and subject-folder subjects 6; topics in each folder, standalone topic folders and unfiled topics 3; Topic Detail and Subject Detail flashcards 10. Notifications keeps its separate server-cursor six-item contract.
- Topic Detail and Subject Detail flashcards share `components/subjects/flashcard-studio-rows.tsx`; enumeration previews use `parseEnumeration`, while View Details retains full answers and hints.
- Due Review Queue uses four counted category filters, keeps unclassified data warnings separate, and explains scheduling in a collapsed disclosure. Continue Learning remains available.

## Phase 08C.2 learner refinements

- Subject Detail All Flashcards and Topic Detail Flashcard Studio use the shared spacious editorial flashcard presentation, with one full-width card per row and at most ten cards per page at every viewport. Topic metadata appears only in Subject Detail; per-card actions are View, Edit, and Delete.
- Subject Overview and Review Reminder occupy an independent, content-driven summary region above the Subject Detail toolbar and collection. Their heights do not depend on flashcard pagination or content height.

## Phase 08C.3 Subject Summary

- Subject Detail's independent 8/4 summary uses a balanced internal 2/2/4 row for Total Flashcards, Due for Review, and Overall Mastery. Mastery by Quiz Mode sits beneath a semantic divider in a full-width row, with horizontal icon/label indicators (four columns on wider screens and 2×2 on mobile). Preserve existing reminder states, official mascot, CTA behavior, and the C.4 flashcard workspace.


## Phase 08E learner refinements

- Use the shared learner navigation for authenticated Subjects hierarchy and quiz back controls. Resolve actual folder ancestry with ownership-scoped reads, and use deterministic mobile parent destinations.
- Keep quiz metadata out of the space above learner heroes; preserve guarded quiz exit behavior.
- Keep completion question-type filtering tied to actual results and use the editorial next-actions hierarchy with natural panel heights.
- Keep Overall Mastery requirement-based and resize its chart responsively. Preserve learner scroll ownership; do not claim the intermittent outer-scroll issue is fixed without reproduction and verification.


## Phase 08F learner modal refinements

- Use the explicit editorial presentation on approved learner dialogs while preserving the default Modal presentation for flashcard editors, Admin, public surfaces, and unrelated overlays.
- Keep the official action-specific mascot bottom-aligned in the blush header and preserve the shared focus, scroll-lock, and animation infrastructure.
- Reuse the learner transfer and read-only flashcard content patterns; preserve existing handlers, data, and destructive safeguards.

## Learner Progress V3

- Use the approved [Progress V3 references](docs/wireframes/learner-v3/progress-v3/README.md) and [implementation record](docs/progress-v3-implementation.md). P1 uses the existing hero, an adaptive 4:8 Learning Overview and Study Activity band, full-width Learning Breakdown, and full-width Study Insights. Share the loaded and loading geometry.
- Keep recorded-answer accuracy separate from requirement-based mastery. Keep lifetime totals independent of the 7/30/90-day activity range, filter topics by owned subject ID before paging, and retain independent tabs with five subjects and six topics per page.
- Challenging Flashcards require at least two attempts and one incorrect answer before ranking and taking two. Preserve the existing ranking, up to three subjects to revisit, and up to five deduplicated completed sessions. The Progress route omits standalone statistics, streak and Featured Badges.
- Use static checks and isolated tests for this handoff. Record browser acceptance separately.

## Learner Review Cycle V3

- Use the approved [Review Cycle V3 references](docs/wireframes/learner-v3/review-cycle-v3/README.md) for authenticated Review routes. Their layouts supersede older Review phases. Use full-width borderless editorial cards, the shared hero and learner navigation. Setup alone uses an internal 5:7 configuration band when space permits.
- Keep Overview’s four due-category controls in one native scroll strip on mobile. Keep Session details collapsed initially. Completion shows three reporting categories, folds enumeration into Multiple Choice and Identification, and filters the complete saved-attempt list independently of score totals.
- Keep Completion’s question review header, filters, and footer outside its capped native list. Pair the loaded and skeleton geometry. Preserve the shared Review artwork-readiness gate, viewport-entry motion, focus reveal, reduced motion, and existing quiz contracts.
- For this approved V3 task, use static checks and isolated tests. Manual browser acceptance is recorded separately in the [Review Cycle implementation notes](docs/review-cycle-v3-implementation.md).

### Review Cycle V3.4.3

- Setup uses borderless editorial radio cards with standalone icons and searchable library selectors. Preserve native radio selection, actual scope eligibility and dependent topic validation. Keep eligible questions and requirement-based mastery in the unified summary.
- Keep Session progress inside the answering card, with a compact track and responsive metadata groups. Join Enumeration Multiple Choice list items for display while preserving option indices, saved values and numbered Enumeration Identification fields. Pair both pages with geometry-matched skeletons. [V3.4.3 implementation](docs/review-cycle-v3-implementation.md#v343-setup-and-session-refinement)

### Review Cycle V3.4.4

- Use SC1.2 responsive minimum heights and spacing for Filter, Scope and Mode. Scope stacks as horizontal rows on narrow panels. Keep the existing D3 selectors, S3.2 summary and radio behavior. The Setup skeleton uses the same geometry.
- True or False uses the original question, official feedback and a neutral proposed-answer panel. Keep one leading icon per segment. Reserve success and error styling for saved grading and state both judgments in feedback. [V3.4.4 implementation](docs/review-cycle-v3-implementation.md#v344-airy-editorial-and-answer-controls)
