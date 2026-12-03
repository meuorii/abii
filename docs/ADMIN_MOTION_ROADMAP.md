# Admin Motion Refinement Roadmap

AMR is a separate, route-scoped motion initiative for the eight authenticated Admin pages. It reuses the Learner viewport reveal primitives while retaining Admin layout, report behavior, chart behavior, and navigation.

## Page sequence: 3–3–2

| Phase | Pages | Scope |
| --- | --- | --- |
| AMR-01 | Overview, Users, Analytics | Strict viewport reveals for report metrics, charts, account directory, tables, and lower activity panels. Resolve the route-level opacity overlap on these pages. |
| AMR-02 | Performance, Security, Announcements | Apply the same independent viewport-entry rules to monitoring, security evidence, and announcement management. |
| AMR-03 | Support, Settings | Apply the same rules to the remaining support and administrator settings workspaces. |

## Shared motion contract

- AMR Phase 01 uses an opt-in Editorial V2 preset on Overview, Users, and Analytics: text 1050 ms, cards 1200 ms, staggered entrances 1100 ms, 180 ms stagger capped at 360 ms, 80 ms base delay, 24 px movement, and `cubic-bezier(0.33, 1, 0.68, 1)` easing. Values begin only after each target independently enters the viewport.
- Other Admin routes retain their existing motion calibration until their AMR phase. Learner and public defaults remain unchanged.
- Every animated card or section observes its own visibility against the Admin workspace scroll root. Tall targets use the existing adaptive threshold and `-10%` bottom root margin.
- Each logical stagger group resets its offsets. Phase 01 uses 180 ms steps capped at 360 ms; later phases retain their established calibration until updated.
- Revealed content stays revealed on reverse scroll. Renders caused by report data, filters, or pagination do not restart already mounted reveals.
- Reduced motion, unavailable observers, keyboard focus, observer cleanup, and Admin native scrolling remain safe.
- Route entry, data loading, authorization, navigation, ECharts behavior, and critical feedback never wait for a reveal.

## Scope controls

Only the phase's named Admin pages and their shared motion plumbing may change. Learner and public surfaces, other Admin pages, backend contracts, session lifecycle, and APRO optimizations stay out of scope. Do not deploy or modify production data. Do not start a later AMR phase as part of the current phase.
