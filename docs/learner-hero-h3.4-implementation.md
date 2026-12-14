# Learner hero H3.4

H3.4 updates shared learner hero artwork below 640px. It uses measured optical sizing in equal text and artwork columns. The [measurement record](learner-hero-h3.4-measurements.md) includes the nine original PNG audits, all 54 responsive calculations and the nine before-and-after comparisons at 393px.

## Findings and sizing

H3.3 gave the artwork 45% of the distributable width and reserved 10px at the bottom. Its strict bounds included faint peripheral pixels, which could make a safely fitted mascot look smaller. The Dashboard file is width-limited at the reference width. Review is height-limited. The layout and source measurements support these conclusions. Perceived prominence still needs visual acceptance.

Use the square root of the alpha ≥128 silhouette area as the primary optical metric. It has units of length, scales linearly with the image, and compares occupied silhouette area without assuming the same pose or aspect ratio. Bounding width, height and center support alignment. Head dimensions cannot be derived reliably from alpha alone. The optical threshold guides size and horizontal centering. The nonzero-alpha rectangle determines the full extent to keep inside the hero.

At 393px with overlay scrollbars, eight active poses were compared at their maximum safe fit. The largest attainable equivalent length was 126.587px for Notifications, which fits 170px of height. That establishes a common optical target. For each asset, divide that target by its source silhouette equivalent length to get its target scale. The calculated frame width is the minimum of the available artwork width, available height times strict aspect ratio, and the target scale times strict width. Uniform scaling follows from that width and the strict aspect ratio. The frame’s left offset aligns the optical midpoint to the artwork region center, clamped within the range that keeps the strict frame inside the region. The Complete asset is calibrated for comparison and has no current hero assignment.

## Layout, safety and scope

- Below 640px, the 180px-minimum hero uses two equal in-flow tracks with 12px left padding, 6px right padding and an 8px gap. Text uses the H3.3 typography, vertical padding and wrapping rules.
- The artwork region begins 8px below the top and ends 2px above the bottom. An extra 3px right inset makes the strict bounds at least 9px from the right edge. All nine optical bottom edges coincide with their strict bottom edges.
- With a 16px radius, the worst permitted rectangle corner is 9px from the right and 2px from the bottom. Its distance from the rounded corner center is √(7² + 14²), approximately 15.65px. The existing mobile entrance moves from 6px above the final position to rest, leaving at least 2px at the upper edge during entry. The same corner calculation applies there. Direct PNG inspection also records the occupied lower bands. The production frame normalizes only transparent pixels.
- The existing shared main, workspace and Review skeletons consume the same geometry and asset metadata. Dashboard retains its placeholder. Existing skeleton image and placeholder choices, loading selectors, error handling, Suspense, reduced motion and reveal timing remain in place.
- Dashboard uses `dashboard.png`. Subjects, its hierarchy, Flashcard Studio, editors and Import Studio use `my-subjects.png`. Review Overview, Setup, Quiz Session, Quiz Completion and the session loading hero use `review.png`. Progress, Badges, Profile, Settings and Notifications use their respectively named learner assets, with Profile using `profile-hero.png`. No additional active learner hero asset was found.
- The 640px-and-up framing uses the original H3.3 classes, inline image styles, historical mascot frames and height breakpoints. Only learner mobile heroes opt into the adjusted entrance offset. Admin and public styles retain their existing offsets and layouts.

## Changed files

| File | Responsibility |
| --- | --- |
| `components/ui/learner-hero-layout.ts` | Shared sizing, alignment, safety and measured optical registry |
| `components/ui/abii-page-hero.tsx`, `app/globals.css` | Mobile learner entrance override while keeping the existing keyframe and timings |
| `scripts/skeleton-system.test.ts`, `tests/e2e/hero-typography.spec.ts` | Compiled geometry checks, asset dimensions, nine calibrations at six widths, and updated future browser expectations |
| `docs/design-system.md`, H3.3 record, this record and the measurements | Current design rules, historical context, full audit and acceptance |

## Acceptance status

**Static** covers source, data, compiled rules or mathematical verification. **Manual** identifies rendered acceptance that remains pending.

| ID | Status | Evidence |
| --- | --- | --- |
| H3.4-01 | Static | Inspected the working tree and current hero, skeleton and readiness source before layout edits. |
| H3.4-02 | Static | All nine original learner assets audited. |
| H3.4-03 | Static | Dimensions read from the PNGs and checked against PNG headers in tests. |
| H3.4-04 | Static | Strict bounds measured at alpha ≥1. |
| H3.4-05 | Static | Optical boxes, areas and diagnostics measured at alpha ≥128. |
| H3.4-06 | Static | Equivalent silhouette length documented above. |
| H3.4-07 | Static | Per-asset calibration and center offsets derived from the audit. |
| H3.4-08 | Static | Tailwind emits equal mobile grid tracks. |
| H3.4-09 | Static | Container width and height constrain the artwork frame. |
| H3.4-10 | Static | Uniform fit enforced by the minimum of width, height and target. |
| H3.4-11 | Manual | Dashboard gains 11.1% in both optical dimensions at 393px in the reference calculation. |
| H3.4-12 | Manual | Review gains 7.6% in both optical dimensions at 393px. |
| H3.4-13 | Manual | All poses share the measured area target. Compare perceived scale on device. |
| H3.4-14 | Static | Strict aspect ratio drives both dimensions. |
| H3.4-15 | Manual | Horizontal containment passes the matrix. Confirm rendered containment. |
| H3.4-16 | Manual | Vertical containment passes the matrix. Confirm rendered containment. |
| H3.4-17 | Manual | Corner envelope verified at rest and entry. Confirm rasterized artwork. |
| H3.4-18 | Manual | Text and art have separate in-flow columns. Check text scaling and long strings. |
| H3.4-19 | Static | Bottom registration uses the measured strict bottom. |
| H3.4-20 | Static | Permanent bottom clearance reduced from 10px to 2px. |
| H3.4-21 | Static | Existing H3.3 typography tokens and selectors retained. |
| H3.4-22 | Manual | Intrinsic height and emergency wrapping retained. |
| H3.4-23 | Static | Existing mobile border removal and wider transparent borders retained. |
| H3.4-24 | Static | Original PNGs and route assignments preserved. |
| H3.4-25 | Manual | Loaded and skeleton paths share geometry and asset variables. Compare live transitions. |
| H3.4-26 | Static | Loading observers, error fallbacks and synchronization retain existing paths. |
| H3.4-27 | Manual | Existing entry timing and easing retained. Verify the mobile translation in motion. |
| H3.4-28 | Static | Existing reduced-motion animation rule retained. |
| H3.4-29 | Manual | Mobile utility scope only. Confirm tablet and desktop baseline. |
| H3.4-30 | Static | Admin skips learner utilities and public heroes use separate markup. |
| H3.4-31 | Static | 54 combinations are documented in the measurement record. |
| H3.4-32 | Static | All nine 393px comparisons are documented. |
| H3.4-33 | Static | Diff covers shared hero sizing, motion, tests and documentation. |
| H3.4-34 | Static | Only local asset inspection, math, static tests and diff review used. |

## Verification and manual acceptance

The 44 focused Node tests in `skeleton-system.test.ts`, `learner-style-compliance.test.ts` and `subjects-v3.test.mjs` passed. They cover the size formulas, corner envelope, PNG canvas dimensions, shared skeleton geometry and emitted Tailwind utilities. TypeScript, focused ESLint and `git diff --check` passed. Pillow, NumPy and SciPy were already installed and used only for read-only local measurements.

Verify at 320, 375, 390, 393, 430 and 639px. Compare Dashboard with Review and at least one other pose. Inspect the smallest width with long greetings, unbroken titles, text scaling and optional metadata. Confirm the lower silhouette stays intact during entry and at rest. Repeat with reduced motion, a failed mascot, slow image loading and Dashboard calendar readiness. Check the skeleton-to-loaded transition. At 640, 768, 1024, 1440 and 1920px, compare the wider geometry and Admin/public behavior with the prior baseline. Actual font metrics, classic scrollbar gutters, image optimization and subpixel layout can affect rendered measurements. Browser acceptance remains pending.
