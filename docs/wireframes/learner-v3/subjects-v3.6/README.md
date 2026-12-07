# Abii Subjects V3.6 — Spacious Editorial Grid

**Approved.** V3.6 supersedes the V3 collection card geometry, grid density, typography, spacing, material pagination, and matching skeletons. The existing V3 workspace architecture remains in effect.

## Visual targets
- FC1.5 / SC1.5 / TC2.7: full-width fixed-count grid tracks, preferred 380px desktop height, 312px example width at 1320px workspace; 24px gap/padding/radius. Grow naturally for long content; avoid clipping.
- Four columns when comfortable; three narrower desktop, two tablet. Mobile folders/topics adaptive two, fallback one; subjects one. Example container widths 1320/1008/720/368/288, not mandatory breakpoints.
- Onest semibold 26px folder, 22–23px subject/topic, 14px metadata, 28px topic count; mobile fluid. 48px desktop action, minimum 44px targets.
- Folder opaque foreground pocket must cover lower paper edges. Keep independent menu above artwork, do not clip dropdown. Subject inline metadata (no pills) and existing Study materials / Subject footer. Topic count and Open Topic stay horizontal; use single column if necessary.
- Local page sizes 8 folders / 8 subjects / 8 topics / 10 flashcards; shared global pagination unchanged. Sparse rows retain track widths. Skeletons use same dimensions and counts.
- Preserve existing V3 hero, editor, modal, flashcard row, auth, route, backend and motion behavior. [Implementation and verification](../../../subjects-v3.6-implementation.md)

## Review
Open index.html locally without a server. Start with details/card-families.svg and the desktop/mobile page references. Data is illustrative and the simplified shell uses mascot placeholders. Onest is declared with a DejaVu Sans fallback. Geometry gives visual targets for runtime verification. Long titles expand the real row as needed. Full-page samples illustrate pagination with further items, while sparse examples illustrate a single page.

No Playwright, browser automation, server, database, build, or deployment.
