# Admin Motion Refinement Roadmap

AMR is a separate, route-scoped motion initiative for the eight authenticated Admin pages. It reuses the Learner viewport reveal primitives while retaining Admin layout, report behavior, chart behavior, and navigation.

## Page sequence: 3–3–2

| Phase | Pages | Scope |
| --- | --- | --- |
| AMR-01 | Overview, Users, Analytics | Strict viewport reveals for report metrics, charts, account directory, tables, and lower activity panels. Resolve the route-level opacity overlap on these pages. |
| AMR-02 | Performance, Security, Support | Apply the same independent viewport-entry rules to monitoring, security evidence, and support workspaces. |
| AMR-03 | Announcements, Settings | Apply the same rules to announcement management and administrator settings. |

## Shared motion contract

- Text reveals remain 780 ms, card reveals 840 ms, and staggered entrances 820 ms, with the existing reveal distances and cubic Bézier easing.
- Every animated card or section observes its own visibility against the Admin workspace scroll root. Tall targets use the existing adaptive threshold and `-10%` bottom root margin.
- Stagger offsets advance by 120 ms and are capped at 240 ms; each logical group resets its offsets.
- Revealed content stays revealed on reverse scroll. Renders caused by report data, filters, or pagination do not restart already mounted reveals.
- Reduced motion, unavailable observers, keyboard focus, observer cleanup, and Admin native scrolling remain safe.
- Route entry, data loading, authorization, navigation, ECharts behavior, and critical feedback never wait for a reveal.

## Scope controls

Only the phase's named Admin pages and their shared motion plumbing may change. Learner and public surfaces, the other five Admin pages, backend contracts, session lifecycle, and APRO optimizations stay out of scope. Do not deploy or modify production data. Do not start a later AMR phase as part of AMR-01.
