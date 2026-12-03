# Admin Motion Refinement Roadmap

AMR is a separate, route-scoped motion initiative for the eight authenticated Admin pages. It reuses the Learner viewport reveal primitives while retaining Admin layout, report behavior, chart behavior, and navigation.

## Page sequence: 3–3–2

| Phase | Pages | Scope |
| --- | --- | --- |
| AMR-01 | Overview, Users, Analytics | Editorial V2 strict viewport reveals for report metrics, charts, account directory, tables, and lower activity panels. Resolve route-level opacity overlap. |
| AMR-02 | Performance, Security, Announcements | Editorial V2 independent reveals for monitoring, session security, evidence, announcement panels, and Create/Edit Announcement sections. |
| AMR-03 | Support, Settings | Complete Editorial V2 on Support and Settings. Implementation and static/build validation are complete; final visual acceptance is deferred to the user. |
| AMR-03.1 | All eight Admin heroes | Independently calibrate the eyebrow, heading, description, and mascot entrance while leaving hero backgrounds and Admin content reveals independent. |
| AMR-03.3 | All eight Admin pages and Create/Edit Announcement | Unify viewport-aware outer motion and opacity-free inner motion across Admin content while preserving hero and loading handoff timing. |
| AMR-03.3.1 | Remaining Admin notices and controls | Add inner reveals to the Overview reporting form and five report/status banners without changing immediate feedback or shared motion behavior. |

## Shared motion contract

- AMR Phase 01 uses an opt-in Editorial V2 preset on Overview, Users, and Analytics: text 1050 ms, cards 1200 ms, staggered entrances 1100 ms, 180 ms stagger capped at 360 ms, 80 ms base delay, 24 px movement, and `cubic-bezier(0.33, 1, 0.68, 1)` easing. Values begin only after each target independently enters the viewport.
- AMR Phase 02 uses the same opt-in preset on Performance, Security, and Announcements. Create/Edit Announcement reveals its heading, main form column, Notification Preview, Audience Preview, and action footer independently; feedback and confirmation dialogs remain immediate.
- AMR Phase 03.1 scopes hero-only entrance overrides to `.admin-page-hero`: eyebrow 1050/0 ms, heading 1050/180 ms, description 1050/360 ms, and mascot 1200/180 ms. Text moves 24 px, mascot 18 px, with `cubic-bezier(0.33, 1, 0.68, 1)` easing. The blush background does not animate, and reduced-motion rules remain active.
- AMR Phase 03.3 keeps the shared outer layer at 1050/1200/1100 ms, 80 ms base delay, 180 ms grid steps capped at 360 ms, and 24 px movement. The inner Editorial V2 preset uses an 800 ms, 8 px translation with local offsets of 80/180/280/360 ms; it preserves opacity so nested content does not compound fades. Headings, reporting controls, the announcement workspace toolbar, learner directory rows, security evidence rows, and support conversation items use the inner layer. Both layers use `cubic-bezier(0.33, 1, 0.68, 1)` and each reveal observes its own viewport eligibility. Hero CSS timing and Phase 03.2 readiness handling stay independent.
- Other Admin routes retain their existing motion calibration until their AMR phase. Learner and public defaults remain unchanged.
- Every animated card or section observes its own visibility against the Admin workspace scroll root. Tall targets use the existing adaptive threshold and `-10%` bottom root margin.
- Each logical stagger group resets its offsets. Phase 01 uses 180 ms steps capped at 360 ms; later phases retain their established calibration until updated.
- Revealed content stays revealed on reverse scroll. Renders caused by report data, filters, or pagination do not restart already mounted reveals.
- Reduced motion, unavailable observers, keyboard focus, observer cleanup, and Admin native scrolling remain safe.
- Route entry, data loading, authorization, navigation, ECharts behavior, and critical feedback never wait for a reveal.

## Verification record

- AMR Phase 01: `npm run typecheck`, targeted ESLint on the motion primitive, Admin content wrapper, and three route files, and `git diff --check` passed. Browser timing and visual acceptance were deferred by the phase execution policy.
- AMR Phase 02: `npm run typecheck`, targeted ESLint on the three route files and announcement editor, and `git diff --check` passed. Browser timing and visual acceptance are intentionally deferred by the phase execution policy.
- AMR Phase 03: `npm run typecheck`, targeted ESLint on Support/Settings route and component files, `git diff --check`, and `npm run build` passed. The build generated all 44 static pages and reported existing warnings in `components/app-shell.tsx`, `lib/mongodb.ts`, and `lib/quiz/normalize.ts`. No browser checks or screenshots were run; final visual acceptance is deferred to the user.
- AMR Phase 03.1: typecheck, targeted ESLint on both hero components, and `git diff --check` passed. Manual visual acceptance remains pending.
- AMR Phase 03.2: initial route content and its hero now resolve within the same readiness scope; route Suspense fallbacks pair the existing hero and report skeletons. Settings pairs its client loading skeleton with the hero skeleton. Editorial V2 hero entrances wait until reveal controls are prepared, while pre-hydration Admin content reveals stay hidden to avoid visible-hidden-visible transitions. Create/Edit Announcement remains hero-free. Typecheck, targeted ESLint, and `git diff --check` passed. No visual checks were run.
- AMR Phase 03.3: shared inner translation preset and route heading/control/list applications are recorded in the implementation log. Static validation passed; no browser or visual checks were run.
- AMR Phase 03.3.1: Overview reporting controls, Performance coverage/collection banner, Security evidence/recorded banner, announcement delivery-disabled notice, and Settings incomplete-monitoring notice use the existing inner reveal. Immediate settings feedback, session warnings, and alert roles remain intact. Typecheck, targeted ESLint, and `git diff --check` passed; manual visual acceptance remains pending.
- AMR Phase 03.3: shared inner translation preset and route heading/control applications are recorded in the implementation log. Static validation passed; no browser or visual checks were run.
- User-reported status: AMR Phases 01–02 are accepted. Phase 03 implementation is complete; visual acceptance remains outstanding.

## Scope controls

Only the phase's named Admin pages and their shared motion plumbing may change. Learner and public surfaces, other Admin pages, backend contracts, session lifecycle, and APRO optimizations stay out of scope. Do not deploy or modify production data. Do not start a later AMR phase as part of the current phase.
