# Abii Unified Import Studio V2 — Pure Editorial Workspace Edition

Status: **Final design reference for approval; not implemented.**

Selected: IS2.1 Editorial Segments, SU2.2 Full-width Editorial, SP2.2 Horizontal Processing Grid, PI3.1 Pure Writing Studio, IR2.1 Pure Library Studio, IC2.1 Direct Return + Toast.

## Open the references
1. Extract the entire ZIP into `docs/wireframes/learner-v3/unified-import-v2/` in the Abii repository (proposed location; do not overwrite Smart Import V1 references).
2. Open `index.html` locally. Pick a screen/state and viewport (1440, 1024, 768, 390, 320px).
3. Review `FUNCTIONAL_SPEC.md`, then `APPROVAL_CHECKLIST.md` (64 consolidated requirements).
4. Keep `manifest.json` and the `wireframes/` folder together. All 130 SVGs are standalone, static design references.

## Source-of-truth hierarchy
- User-selected compositions and this approved specification govern import workspace structure and workflow.
- Current `components/subjects/flashcard-studio-rows.tsx` governs exact card geometry, typography, padding, color tokens, enumeration wrapping, and View/Edit/Delete action treatment. Existing topic and subject library behavior must remain visually unchanged. Reuse rather than duplicate styling.
- Existing `AbiiPageHero`, navigation, Button, Modal, Toast, PaginatedCollection, checkbox, motion and skeleton components govern actual visual behavior. Mascot slots and learner navigation in these SVGs are schematic; actual assets and chrome are not embedded. SVGs use system fallback if Onest is unavailable. Review wireframes show two illustrative rows out of a twelve-card batch; real pagination remains ten per page. Counts and filenames are illustrative.
- Attached source snapshot (2026-12-13): `components/subjects/import/{review,upload,smart-import,edit,skeletons}.tsx`, `components/subjects/import/{layout,client}.ts`, `components/subjects/flashcard-studio-rows.tsx`, `lib/subjects/workspace.ts`, `docs/smart-import-v1.md` and its original functional specification. Inspect latest actual repository before implementation; snapshot is not live runtime verification.

## Design intent
One full-width workspace, one restrained segmented step grid, one familiar list. No statistics cards, extra panels, AI shortcut tiles, fake progress percentages, dedicated completion page or new learner sidebar item. Essential error, privacy, coverage and duplicate information is still visible when relevant. Both import methods share a review presentation but keep method-specific backend rules.

## Limitations and QA
Static visual references are not rendered React screenshots or a working import system. Source-derived layout rules take precedence over illustrative geometry. Sample skeletons establish matching layout regions; actual skeleton count/height and loading behavior must follow current components. Visual acceptance, accessibility, integration and persistence require implementation-time checks. No application source, server, production database, deployment or Playwright was run or changed.
