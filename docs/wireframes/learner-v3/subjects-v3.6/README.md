# Abii Subjects V3.6 — Spacious Editorial Grid

**PROPOSED — pending user approval.** Separate reference pack; does not replace approved V3.

## Visual targets
- FC1.5 / SC1.5 / TC2.7: full-width fixed-count grid tracks, preferred 380px desktop height, 312px example width at 1320px workspace; 24px gap/padding/radius. Grow naturally for long content; avoid clipping.
- Four columns when comfortable; three narrower desktop, two tablet. Mobile folders/topics adaptive two, fallback one; subjects one. Example container widths 1320/1008/720/368/288, not mandatory breakpoints.
- Onest semibold 26px folder, 22–23px subject/topic, 14px metadata, 28px topic count; mobile fluid. 48px desktop action, minimum 44px targets.
- Folder opaque foreground pocket must cover lower paper edges. Keep independent menu above artwork, do not clip dropdown. Subject inline metadata (no pills) and existing Study materials / Subject footer. Topic count and Open Topic stay horizontal; use single column if necessary.
- Local page sizes 8 folders / 8 subjects / 8 topics / 10 flashcards; shared global pagination unchanged. Sparse rows retain track widths. Skeletons use same dimensions and counts.
- Preserve existing V3 hero, editor, modal, flashcard row, auth, route, backend and motion behavior. Scope includes workspace-cards.tsx, workspace-layout.ts, workspace-skeleton.tsx, local material page-size constant and focused tests/docs after approval.

## Review
Open index.html locally without a server. Start with details/card-families.svg and the desktop/mobile page references. All data illustrative, shell simplified, mascot represented by placeholders. Onest declared with DejaVu Sans fallback; use existing actual assets and typography in implementation. Geometry is a design target, not verified runtime CSS. Long titles must expand the real row as needed. Pagination assumes further items for full-page samples; sparse examples assume final/single page. No app files edited.

No Playwright, browser automation, server, database, build, or deployment.
