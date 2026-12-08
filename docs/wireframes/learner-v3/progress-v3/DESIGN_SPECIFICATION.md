# Progress V3 — Approved design specification

## 1. Purpose and structure
Progress is a personal learning journal: long-term mastery and accuracy, period-specific activity, learning breakdown, and improvement/history. Retain the official `AbiiPageHero` Progress variant and existing copy/mascot. Do not alter Dashboard, Subjects, Review Cycle, Badges or Admin. Remove the five standalone statistics cards and consolidate their meaningful data; remove Current Study Streak and Featured Badges from **Progress only**. No data deletion. Four cards across three content regions below hero:
1. P1: Learning Overview (4 columns) + Study Activity (8 columns), aligned when comfortable.
2. LB1: full-width Learning Breakdown, Subjects (default) / Topics.
3. SI1: full-width Study Insights, Needs Practice (default) / Recent Sessions.

## 2. Airy design system
Use existing semantic tokens, Onest, borderless white cards, meaningful blush emphasis, no gradients or additional mascot artwork. Use a 12-column grid when appropriate, flexible min-width:0 and natural heights. No hover lift on noninteractive surfaces. No nested horizontal scroll tables or list scrollers; page scrolls naturally. Existing app shell and spacing abstractions remain authoritative.

| Token | Value |
|---|---|
| Main | #FFF9FC |
| Outer | #FFF4F8 |
| White | #FFFFFF |
| Secondary/hero | #FFE8EF |
| Primary | #F8769C |
| Text | #30262B |
| Muted | #6F5964 |
| Divider | #E8DDE1 |
| Hover | #EC658D |
| Pressed/deeper pink | #D9547D |
| Semantic success | #69CFA5 / #EAF8F0 / #245E45 |
| Warning | #F2C66A / #FFF7E5 / #775315 |
| Error | #F07875 / #FFF0EF / #8A3535 |
| Info | #F8769C / #FFF1F5 / #30262B |

| Geometry | Desktop | Tablet | Mobile |
|---|---:|---:|---:|
| Main content gap | 24 | 20 | 16 |
| Outer card padding | 24 | 24 | 16 |
| Outer card radius | 24 | 20 | 16 |
| Section heading | 20 | 20 | 18 |
| Heading-to-content gap | 24 | 20 | 16 |
| Internal group gap | 24 | 20 | 16 |
| Detail row padding | 20 | 20 | 16 |
| Detail row gap | 16 | 16 | 12 |
| Main metric target | 40 | 36 | 32 |
| Progress track | 8 | 8 | 6 |
| Plot target | 300–320 | 280–300 | 240–260 |
| Donut target | 224–240 | Adapt | Adapt |
| Hero minimum target | 280 | 240 | 180 |
| Interaction targets | ≥44 | ≥44 | ≥44 |

All dimensions in CSS px; targets, not rigid content heights. Supporting line height 1.6. Smaller secondary metrics and center labels adapt naturally. Maintain complete labels and names, even at 320 px and with expanded sidebar. Existing brand-white primary text is retained by approval; known contrast limitation must not be represented as WCAG conformance.

## 3. P1 and responsive compositions
| Viewport | Reference workspace | Band | Details |
|---|---:|---|---|
| 1440 | 1128 | 4:8 horizontal | Horizontal row metrics; practice 60:40 |
| 1024 | 752 | Stacked reference, split only if genuinely comfortable | Adaptive rows |
| 768 | 736 | Stacked | Adaptive rows; practice groups stack |
| 390 | 358 | Stacked | Name above metrics; two metrics when readable |
| 320 | 288 | Stacked | Stack metrics, wrap labels |

Reference workspace accounts for schematic shell/padding. Do not hard-code these shell dimensions. Actual workspace width drives layout. Use 4:8 on spacious desktop, stack before the donut, chart, tabs or long labels compress. Constrained full-width overview may use horizontal donut/description; mobile centered vertical. Keep 7/30/90-day controls reachable. Avoid hard fixed heights and chart label distortion. Equal-height cards only in the horizontal band, with modest natural breathing room; no empty stretches on stacked layouts.

## 4. LO1 — Learning Overview
Title, short supporting copy, ECharts requirement-based mastery donut, center percentage, completed/total requirements below. Retain fully mastered cards/total cards and overall recorded-answer accuracy as two inline metrics separated from donut by a subtle divider. Lifetime statistics initially collapsed with 44px trigger, chevron, accessible expanded state. Expanded panel contains existing all-available lifetime attempts and durable completed-session totals; these are independent of selected chart range and reflect history-clear semantics. Preserve values while expanding/collapsing; do not remount chart. No mastery requirements: show explanation, no fake 0%; real requirements but no completions: 0%; complete requirements: 100%. Accuracy null: em dash; keep independent valid metrics. Unavailable data is not zero. Use actual recorded counts and existing mastery semantics, not demo values.

## 5. SA1 — Study Activity
Retain Apache ECharts and `buildStudyActivity`. Default 7 days; 30 and 90 selectable. Selected-period answer attempts and completed sessions above chart, both series shown concurrently on a shared zero-based count axis, non-stacked. Solid #F8769C answer-attempt line / #FFE8EF area; dashed #D9547D completed-session line / subtle blush area. Preserve daily study-timezone buckets, zero days, actual integer counts, no interpolated records or invented trends. Chart height targets above. Responsive x labels, no clipping, both series distinguishable by line style and external legend. Tooltip displays date plus both exact counts, anchored and viewport-contained, with existing hover/touch and accessible equivalents. Preserve chart resizing, no remount on range changes. True zero activity retains actual zero totals and neutral zero lines plus explanation; unavailable data displays em dash and unavailable message. No duplicate lifetime metrics here. Preview chart data are illustrative.

## 6. LB1 — Learning Breakdown
Replace duplicate subject comparison EChart and scroll table, plus separate Topic Mastery card, with two accessible tabs. Subject default; subject row is spacious name/metadata, Accuracy and Mastery groups, actual subject route. Metadata: total flashcards, unique reviewed cards, fully mastered cards; accuracy from recorded answers (null = em dash with no history); mastery from actual completed/total requirements and percentage, no requirements = neutral explanation. Never combine accuracy and mastery. Topic row: name, parent subject, total/mastered cards, requirement progress, actual topic route; no new topic accuracy metric. Preserve actual ordering and identifiers. Subject filter only on Topics, using actual subject IDs, all subjects default, existing collection, no new network request. Preserve existing filter availability (e.g. only one subject may not need a selector). Filter before slicing. Complete long labels, wrap on narrow views. Page size 5 subjects / 6 topics, independent positions by tab, reset topic page on filter change, clamp after collection shrink, hide pagination for one page. Use scoped shared learner pagination, correct ranges, focus retention and disabled boundaries; no fake counts. Row links use subtle color feedback, no card lift. Existing destinations `/subjects/{id}` and `/subjects/{subjectId}/topics/{topicId}`; actual ownership and routing remain authoritative. Empty library retains My Subjects action; no topics vs empty filtered collection are distinct. Filter-reset action only resets local filter.

## 7. SI1 — Study Insights
Needs Practice default, Recent Sessions second. Practice groups: Challenging Flashcards (2), Subjects to Revisit (up to 3). On wide desktop use ~60:40 internal split with subtle divider; narrow stack. Challenging row: full question, subject, wrong/total, wrong rate, existing owned-subject destination. Existing ranked selection must now require `total >= 2 && wrong > 0` BEFORE ranking and taking two; retain wrong count, attempt count, recency and stable ID tie-breaker. No grading, scheduling or mastery changes. No challenges: supportive neutral message. Subjects to Revisit retains existing ≥3 recorded answers threshold, ascending accuracy order, up to 3, actual subject routes. This is relative comparison, not a failing-grade classification. Insufficient history distinct from no challenging cards. Recent Sessions: latest five deduplicated completed sessions, latest-first, actual subject label, mode, date, correct/answered and accuracy (unavailable when null), retain existing Review destination. No fabricated direct session link, no fake full-history pagination. Existing completed session retention/history-clear behavior protected. Empty history retains existing Review action.

## 8. Data and loading states
Preserve valid, zero, unresolved, unavailable, empty, insufficient-history and retrieval-failure states separately. No false accuracy 0% when no recorded answers, no fake mastery 0% without requirements, no made-up history. Initial failure uses actual existing error boundary/recovery (reference is schematic, not a new route redesign). No new error/API contracts. Initial skeleton matches hero and four cards, default Subjects/Needs Practice, lifetime collapsed, same layout utilities/chart dimensions/padding/gaps/rows. Unknown collection placeholders are neutral representative geometry, not asserted real row count, page totals or selections. Alternate component skeletons are references for already-known content only, not a requirement to show a full loading skeleton on local interactions. Remove old stat-card and badge skeletons. Preserve synchronized initial readiness and scrollbar stability.

## 9. Motion and accessibility
Strict viewport entry; 120ms stagger, 240ms cap; existing observer/focus fallback and reduced motion. Independent card reveals, no global opacity shell or replay on tab, range, filtering, page or disclosure changes. Lifetime expansion/collapse 180–240ms; progress width approx. 240ms; local tab content transition restrained, no layout-shift-inducing hover/press. Noninteractive panels static. Visible keyboard focus, accessible tabs (tablist/tabpanel or appropriate existing semantics), labeled filters, disclosure expanded state, correct pagination disabled/active state, ≥44px controls, progressbar semantics, readable counts and chart description / accessible underlying values. Do not rely on color, tooltips, or icon shape alone. Preserve touch, keyboard and reduced-motion. No claims of runtime/browser or full accessibility conformance from reference files.
