# Progress V3 — Airy Balanced Learning Journal

The [approved Progress V3 interface package](wireframes/learner-v3/progress-v3/README.md), its [design specification](wireframes/learner-v3/progress-v3/DESIGN_SPECIFICATION.md), and its [implementation contract](wireframes/learner-v3/progress-v3/IMPLEMENTATION_CONTRACT.md) govern this interface. The package's 15 approved requirements describe the visual reference contract. Its static validation applies to the reference files. Application verification is recorded below.

## Reconciliation with the approved requirements

| Design checks | Final brief sections | Application implementation |
| --- | --- | --- |
| D01–D04 | 1–7, 17 | P1 keeps the shared Progress hero, copy, emphasis and official mascot. Four borderless white cards share the learner workspace. The 4:8 analytics band begins at a 58rem workspace width and stacks below it. Spacing uses 16/20/24px by available width, with 16/24/24px panel padding and natural row height. |
| D05–D07 | 8–9, 18 | LO1 retains the ECharts requirement donut, separate fully mastered and overall accuracy values, and an initially collapsed Lifetime statistics disclosure. Zero requirements, actual zero mastery, missing data, and null accuracy have distinct presentations. The disclosure uses native semantics and a 200ms size transition where supported. |
| D08–D09 | 10, 18, 20–22 | SA1 retains 7/30/90-day slicing, the shared integer count axis, both non-stacked series, independent period totals, and durable, study-timezone aggregation. The plot uses 252/292/316px heights with sparse short labels below 420px of chart width. A daily data table offers every date and value without a tooltip. An unavailable chart keeps its available text and data. |
| D10–D14 | 11–12, 17–18, 21–22 | LB1 combines Subjects and Topics under accessible tabs. Rows carry actual card counts, parent names, answers and requirements as applicable, with owned-detail destinations. The subject-ID filter runs before slicing, resets only Topic pagination, and shares the existing searchable selector. Shared pagination gives five Subjects and six Topics per page, independent positions, clamping, truthful ranges and hidden single-page controls. |
| D15–D18 | 13–15, 18, 22 | SI1 defaults to Needs Practice. It uses an adaptive 60:40 split, genuine challenge and revisit counts, and the actual latest five deduplicated completed sessions. Challenge eligibility runs before existing wrong-count, total, recency and stable review-ID ranking. Revisit eligibility still needs three answers. Recent Sessions retains the Review destination and presents actual correct/answered values alongside nullable accuracy. |
| D19 | 16, 22–23 | Progress omits the standalone statistics, comparison chart/table, streak value and Featured Badges stream. Progress also opts out of its unused historical review-day facet. The service retains its previous default for other callers. Owned card and catalog access, durable repairs, deduplication and history-clear logic retain the existing server paths. |
| D20–D23 | 17–18, 20–22 | Container queries use the learner workspace and card widths. Long labels and names can wrap. Tabs support arrow keys, Home and End with roving focus. The shared progress, pagination and filter controls retain accessible names and focus treatment. Required server retrieval still uses the existing error boundary. Schematic unavailable states are represented only where the source or chart presentation can resolve an unavailable value. |
| D24–D28 | 19–24 | The real route loader and artwork-readiness fallback share P1 geometry, default tab layouts and neutral chart/row details. The four panels reveal independently through existing viewport motion and reduced-motion support. Local controls preserve the loaded page and chart instances. Scoped variants keep the other learner and Admin surfaces on their existing contracts. Static checks are recorded below. |

## Analytics and scope

- Challenging Flashcards apply the exact eligibility rule `total >= 2 && wrong > 0` before ranking and limiting. Owned card resolution and the maximum of two results remain in place.
- Lifetime attempt counts come from the existing owned-card review counts. Lifetime completed-session counts come from the durable completed-session loader. Neither is derived from the active Study Activity period.
- Existing analytics record, schema, and API behavior are preserved. The unused badge stream and review-day facet were removed from Progress execution. The saved histories and shared badge/streak features retain their existing paths.
- Independently available counts remain visible when mastery or answer accuracy is unavailable. Missing metadata is shown as unavailable. A real zero remains zero.

## Static verification

Authorized commands run from the repository root:

```powershell
npm run typecheck
& .\node_modules\.bin\eslint.cmd 'app/(authenticated)/progress/page.tsx' components/charts/learning-activity-options.ts components/progress/mastery-progress-bar.tsx components/progress/progress-dashboard.tsx components/progress/progress-analytics.tsx components/progress/progress-collections.tsx components/progress/progress-layout.ts components/progress/progress-types.ts components/ui/learner-pagination.tsx components/ui/paginated-collection.tsx components/ui/main-page-skeletons.tsx lib/progress/challenging-cards.ts lib/quiz/service.ts scripts/progress-v3.test.ts scripts/learning-activity.test.ts scripts/skeleton-system.test.ts
node --conditions=react-server --import ./scripts/register-typescript.mjs --test scripts/progress-v3.test.ts scripts/learning-activity.test.ts scripts/study-day.test.ts scripts/skeleton-system.test.ts scripts/learner-style-compliance.test.ts scripts/review-cycle-v345.test.ts
git diff --check
```

TypeScript and focused ESLint passed. All 42 isolated tests passed. Git's diff check passed with Windows line-ending notices. A supplementary whitespace check covered the untracked deliverables. The existing database-backed Progress analytics tests were inspected and excluded. The isolated tests cover rank eligibility and ties, filter order and paging, timezone and activity behavior, durable-completion merging and history boundaries, and the shared loading and styling contracts.

Browser automation, screenshots of the live app, servers, database execution, builds and deployment were outside the approved verification. Layout parity, responsive rendering, keyboard and touch behavior, and assistive-technology output remain pending. Native disclosure animation depends on browser support for interpolated intrinsic sizes. The approved white-on-primary-pink treatment is about 2.60:1 at rest, and the primary pink progress fill has about 1.97:1 contrast against the neutral track. Values and series labels are also available as text.

## Manual acceptance pending

### Responsive layout

- [ ] At 1440px, verify the 4:8 analytics band, horizontal detail metrics, and 60:40 practice groups.
- [ ] At 1024px, verify the constrained workspace adapts and the stacked Overview uses its available horizontal space.
- [ ] At 768px, verify tablet stacking, internal spacing, and room for chart controls.
- [ ] At 390px, verify the mobile order, readable metric groups, and full-width controls where appropriate.
- [ ] At 320px, verify narrow layouts stack or wrap complete labels, controls and dates.
- [ ] Compare expanded and collapsed sidebar states. Check comfortable internal padding, long names and questions, no clipping or horizontal page overflow, and the existing hero alignment and official artwork.

### Learning Overview and Study Activity

- [ ] Confirm mastery percentages and completed/total requirements for real 0%, intermediate and 100% data, no requirements and unavailable mastery.
- [ ] Compare fully mastered counts and recorded-answer accuracy, including 0% and unavailable accuracy.
- [ ] Confirm Lifetime statistics starts collapsed, expands and collapses, and retains the same totals while the Study Activity period changes.
- [ ] Exercise 7, 30 and 90 days. Compare both visible series, exact hover/touch tooltip values and the daily data table against the period totals.
- [ ] Resize the chart with the sidebar and viewport. Check sparse date labels, zero-activity periods and unavailable chart/data states.

### Learning Breakdown

- [ ] Switch Subjects and Topics. Read full names and compare real accuracy, mastery, requirements and counts.
- [ ] Confirm the subject-ID filter, filtered-empty handling, reset behavior, and no unnecessary filter with a single subject.
- [ ] Check five Subjects and six Topics per page, preserved independent page positions, Topic page reset on filter, Previous/Next boundaries, final partial pages and hidden single-page pagination.
- [ ] Open actual Subject and Topic destinations. Check empty and unavailable collections.

### Study Insights

- [ ] Switch Needs Practice and Recent Sessions without resetting other controls.
- [ ] Confirm at most two challenging cards, each with at least two attempts and at least one incorrect answer, and up to three eligible subjects to revisit.
- [ ] Check the latest five deduplicated completed sessions, real correct/answered and accuracy, empty or unavailable practice/history, and the Review destination.

### Loading, interaction and accessibility

- [ ] Compare the full-page skeleton and default tabs against the loaded page. Confirm no standalone statistics or Featured Badges placeholders and synchronized artwork readiness.
- [ ] Check viewport entry, no full-page replay on local changes, keyboard navigation and visible focus, disclosure and pagination labels, touch targets, reduced motion and stable scrolling.
- [ ] Spot-check previously approved learner pages that consume shared charts, progress bars or pagination.

## V3.1 — Pure Editorial Refinement

The approved V3.1 brief supersedes the earlier presentation of Learning Breakdown and Study Insights. The P1 arrangement, hero, Learning Overview, 4:8 analytics band, Study Activity and their loading states retain the V3 implementation.

### Reconciliation of the 47 approved requirements

| Requirement group | Count | Implementation |
| --- | ---: | --- |
| Learning Breakdown — header and desktop rows | 5 | Keep the full-width white card and align its heading and neutral tab track at comfortable widths. Separate flat rows with a single divider. Use a 70:30 split and place Flashcards, Reviewed, Mastered and numeric Accuracy on one desktop line. Keep the navigation affordance in the existing owned-detail link. |
| Learning Breakdown — M1 and Topics | 5 | Group the label, large actual mastery percentage, white track with pink fill, and requirement count in one blush panel. Preserve complete topic and parent subject names and actual total and mastered counts. Topic mastery remains independent of subject accuracy. |
| Learning Breakdown — R1.1C and responsive geometry | 5 | At 43rem of card content width, switch directly between desktop statistics and the mobile inline metadata strip. The mobile subject panel pairs Mastery and Accuracy, divides them vertically, and spans one mastery track below. Topics use a full-width mastery-only panel. Spacing and flow allow complete names and large values to wrap. |
| Learning Breakdown — functional and data states | 5 | Keep existing searchable subject-ID filtering before paging. Preserve five-subject and six-topic limits, independent page positions, topic-only filter reset, clamping, truthful ranges, and the existing destinations. Preserve zero, missing data, no requirements, and empty or unavailable states. |
| Study Insights — tabs and practice layout | 5 | Reuse the editorial header and accessible tabs. Needs Practice opens by default. A 49rem card query enables the natural-height 60:40 grid, with Challenging Flashcards first in the stacked view. Both groups stretch to the taller group in the split layout. |
| Study Insights — challenging flashcards | 5 | Use flat questions with dividers, complete question and parent names, and actual incorrect counts and rates below the identity. Keep individual subject links, existing eligibility and ordering, the two-card limit, and separate empty and unavailable copy. |
| Study Insights — subjects to revisit | 5 | Group up to three eligible subjects in one blush panel with white accuracy tracks, owned subject destinations, a shared footer action and natural desktop footer alignment. Preserve the ranked data and the insufficient-history and unavailable states. |
| Study Insights — recent sessions | 5 | Keep five deduplicated sessions in flat informational rows with 70:30 desktop and stacked mobile geometry. Each accuracy panel shows the actual nullable percentage and correct/answered count. Use one Review footer with an outline action for history and a primary action for an empty history. |
| Final implementation scope | 7 | Implement LB2.2A, M1, R1.1C, SI2.2A, session accuracy panels, local 60–30–10 surfaces and matching lower skeletons. The route loader stays on Subjects and Needs Practice. Alternate skeletons accept an explicitly known tab without adding loading to local interactions. Keep the existing motion, accessibility, data and ownership contracts. |

The local Progress-row variant of the shared progress bar uses a white track and pink fill. The Review Summary and default variants keep their existing presentation. Accuracy remains a numeric value in Learning Breakdown. Subjects to Revisit retains its recorded-accuracy track.

### V3.1 static verification

```powershell
npm run typecheck
& .\node_modules\.bin\eslint.cmd components/progress/progress-collections.tsx components/progress/progress-layout.ts components/progress/progress-dashboard.tsx components/progress/mastery-progress-bar.tsx components/ui/main-page-skeletons.tsx scripts/progress-v3.test.ts
node --conditions=react-server --import ./scripts/register-typescript.mjs --test scripts/progress-v3.test.ts scripts/learning-activity.test.ts scripts/study-day.test.ts scripts/skeleton-system.test.ts scripts/learner-style-compliance.test.ts scripts/review-cycle-v345.test.ts
git diff --check
```

TypeScript and focused ESLint passed. All 46 isolated tests passed. Git's diff check passed with Windows line-ending notices, and the new-file whitespace check passed. A pre-edit comparison confirmed that 16 protected files retained identical SHA-256 hashes, including the route, learner shell, analytics, charts, shared pagination, filter, and motion. The upper layout constants, rendered analytics sections and loading sections also matched the pre-edit source.

Browser automation, screenshot capture, servers, database execution, production builds and deployment were outside this handoff. Visual comparison, responsive behavior and assistive-technology output require manual acceptance. The approved primary pink fill and chevrons have about 2.60:1 contrast against white. Visible values and link text accompany those accents.

### V3.1 manual acceptance pending

**Learning Breakdown**

- [ ] Verify flat subject rows with subtle dividers and a comfortable desktop 70:30 split.
- [ ] Check all four desktop statistics in one row and the dedicated M1 blush mastery panel.
- [ ] Confirm the mobile inline Flashcards, Reviewed and Mastered metadata, shared Mastery/Accuracy panel, and one mastery-only track.
- [ ] Verify there is no mobile 2×2 statistics grid and the Topics panel has no Accuracy column.
- [ ] Read complete subject, topic and parent names. Exercise the existing subject filter, ID-based results, five-subject and six-topic limits, independent page positions, topic-only reset, clamping and actual destinations.

**Study Insights**

- [ ] Check the equal-height 60:40 practice grid on desktop, natural stacking on mobile and flat question rows with metrics beneath their identity.
- [ ] Verify the single continuous blush Subjects to Revisit panel, its accuracy tracks, individual links and one View all subjects action.
- [ ] Confirm challenge eligibility and the actual two/three/five limits for questions, revisit subjects and sessions.
- [ ] Verify dedicated session accuracy panels, mobile stacking, recorded correct/answered values and the shared Review footer.

**Responsive behavior and visual quality**

- [ ] Check 1440px, 1024px, 768px, 390px and 320px with the learner sidebar expanded and collapsed where available.
- [ ] Check local brand surfaces, internal breathing room, natural wrapping and absence of clipping or horizontal overflow.
- [ ] Compare responsive default and known-tab skeletons with loaded content. Check zero, empty, sparse and unavailable states.
- [ ] Use keyboard and touch controls. Check focus, viewport entry, reduced motion, and no full-page loading or entrance replay during local interactions.

**Protected components**

- [ ] Compare the existing hero, Learning Overview, mastery donut, Lifetime statistics and Study Activity.
- [ ] Confirm the same chart dimensions, colors, controls, tooltips and lifecycle behavior.
- [ ] Spot-check existing analytics and completed-session history, and other learner pages that share progress, selection or pagination components.
