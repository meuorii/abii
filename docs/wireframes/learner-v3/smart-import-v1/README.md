# Abii Smart Import V1 — Final responsive reference for approval

Selected: SI2.1 Centered Editorial and SI4.1 Editorial Review List. Single consolidated implementation using the user's selected Astra coding model (6.3 Astra label supplied by user; model availability not verified). This reference is a planning artifact, not working application code. Workflow: **Upload → Generate → Review → Save**. No quiz configuration, manual card quantity, or content-coverage selector.

## Package
- `index.html`: offline visual explorer. Choose a state and viewport; open original SVG for inspection. No server needed.
- `wireframes/`: 42 states × 5 widths (1440, 1024, 768, 390, 320) = 210 editable SVG references.
- `manifest.json`: stable state IDs, paths, widths.
- `APPROVAL_CHECKLIST.md`: 64 proposed acceptance requirements.
- `FUNCTIONAL_SPEC.md`: implementation contract and edge cases.

## Layout contract
Reuse actual Abii shared navigation, page hero, official subject/admin mascots, typography, controls, modal and toast systems. Shell, sample data, hero artwork slot and typography fallback are illustrative; replace placeholders using real source assets. Do not replace the existing shell. Desktop 12-column rhythm; upload card centered, max 760px; review reading column centered, max 1000px; tablets adapt without artificial gutters; mobile full content width with 16px outer padding. Use 24px desktop card padding, 16px mobile, flexible heights; avoid fixed height for variable text. Hero heights 280/240/180 desktop/tablet/mobile; mascot bottom anchored; no standalone hero icons. For narrow action rows stack primary first. Admin limits and metrics split only when each card has sufficient width; otherwise stack. Sample SVG pagination shows three cards only for visual brevity; target review pagination 10 drafts per page, cross-page selection, no lost edits. SVGs are not functional or accessible UI; native keyboard semantics must be implemented.

## Design tokens
60% #FFF9FC; 30% #FFE8EF; 10% #F8769C. White utility cards; #30262B primary text; #6F5964 secondary; #E8DDE1 dividers; #FFF1F5 restrained emphasis. Existing white-on-pink CTA and pink eyebrow are retained as brand references; their contrast may not meet WCAG AA for normal text. Audit contrast in actual implementation; resolve any deviation through the design system, not unapproved one-off colors. Use Onest as existing source permits. Semantic success/warning/error surfaces use approved Abii tokens. Motion follows existing 120ms stagger/240ms cap where applicable, strict viewport entry, reduced motion and observer fallback. No fabricated progress or loading numbers.

## Scope and verification
No Abii repository was attached/inspected in this turn. Routes, schema, dependencies, official assets, provider configuration, deployed execution limits, existing authorization, and actual component contracts must be verified against latest source before implementation. Groq GPT-OSS 120B, limits, and libraries are provisional, not verified live here. All displayed usage numbers are illustrative. The package is ready for design/requirements approval; it is not a claim of implementation or runtime verification.
