# Learner hero H3.3 implementation

This record describes the historical H3.3 implementation. [H3.4](learner-hero-h3.4-implementation.md) supersedes its mobile proportions and mascot sizing. The typography, border and wider-screen contracts still apply.

H3.3 applies to the existing shared learner hero below 640px. It removes the visible learner hero border at every width. Dashboard, Subjects and its nested workspaces, Flashcard and Import Studio, Review and Quiz, Progress, Badges, Profile, Settings and Notifications receive the refinement through their existing hero. Pages without a hero keep their current structure.

## Source findings and implementation

The previous mobile layout used a 60:40 split for standard heroes and 70:30 for contextual Subjects. Both placed artwork absolutely across the hero. Standard artwork also had a percentage height and a width cap, which could constrain the frame without maintaining its visible aspect ratio. Contextual headings and descriptions used separate fluid rules. The main, Subjects and Review skeletons each maintained their own geometry. The old artwork bounds excluded some nontransparent source pixels.

For mobile, the loaded and loading layouts use two normal-flow tracks, `minmax(0, 11fr) minmax(0, 9fr)`, after 12px side padding and an 8px gap. The hero starts at 180px and grows with the copy. Text is vertically centered with 16px vertical padding and 6px between blocks. Normal wrapping handles words and emergency wrapping handles long unbroken strings.

| Text | CSS size | Line-height |
| --- | --- | --- |
| Eyebrow | `clamp(0.6875rem, 3vw, 0.75rem)` | 1.35 |
| Heading | `clamp(1.125rem, 5vw, 1.375rem)` | 1.2 |
| Description | `clamp(0.75rem, 3.3vw, 0.875rem)` | 1.5 |

The size-contained mascot cell lets the frame use the smaller of the column width and available height multiplied by the alpha aspect ratio. It centers horizontally and aligns to the bottom with a 12px top clearance and 10px bottom clearance. The bottom clearance leaves room for the existing 8px entrance translation and rounded corners. The same image element still supplies the readiness selector. Its size and offsets normalize only fully transparent margins on mobile. The wider layout uses the original measured dimensions, crop, optical scale and placement. No mascot files were changed.

The learner border disappears on mobile. From 640px, a transparent 1px border preserves the existing content box, height offsets, and artwork anchoring. Admin keeps its visible border. Public pages, auth surfaces and modal headers keep their own styles. Main skeletons retain their existing image or placeholder behavior. Subjects and Review retain placeholder art with the corresponding mobile aspect ratio. Unknown title lengths use the minimum geometry, and Dashboard and Profile retain their existing multi-line placeholders. The existing image readiness, error fallbacks, Suspense, observer, focus and reduced-motion paths still apply.

## Changed files

| Files | Responsibility |
| --- | --- |
| `components/ui/learner-hero-layout.ts`, `app/globals.css` | Shared mobile utilities, measured alpha geometry and type tokens |
| `components/ui/abii-page-hero.tsx` | Applies the shared learner rules and preserves Admin and wider-screen rules |
| `components/ui/main-page-skeletons.tsx`, `components/subjects/workspace-skeleton.tsx`, `components/review/review-skeletons.tsx` | Matching mobile layout with existing loading content and behavior |
| `scripts/skeleton-system.test.ts`, `tests/e2e/{hero-typography,design-system}.spec.ts` | Static regression coverage and updated future browser expectations |
| `docs/design-system.md`, this record | Current design contract and QA |

## Acceptance status

**Static** means source, compiled utilities, source asset bounds or isolated tests establish the stated contract. **Manual** means the implementation is present and rendered acceptance is pending.

| ID | Status | Evidence |
| --- | --- | --- |
| H3.3-01 | Static | Shared mobile utilities apply below 640px to the learner hero and its skeletons. |
| H3.3-02 | Static | Tailwind emits equal scaling of 11 and 9 fractional units with zero intrinsic minima. |
| H3.3-03 | Static | Three rem-bounded clamp tokens compile for the learner mobile slots. |
| H3.3-04 | Static | Standard and contextual learners use the same mobile typography slots. |
| H3.3-05 | Manual | Frame uses the largest proportional box within the bounded art region. Compare perceived scale across poses. |
| H3.3-06 | Manual | Source PNG bounds and fit arithmetic checked. Verify rounding, corner clearance and animation frames in a browser. |
| H3.3-07 | Manual | Independent in-flow columns and emergency wrapping. Verify rendered text and artwork at all widths. |
| H3.3-08 | Static | Existing asset paths and PNGs are intact. |
| H3.3-09 | Manual | Natural and emergency wrapping with intrinsic height. Verify long names and increased font size. |
| H3.3-10 | Manual | Shared mobile padding, gap and bottom alignment. |
| H3.3-11 | Static | Learner mobile border width is zero. Wider learner border is transparent. |
| H3.3-12 | Static | Main, Subjects and Review skeleton families use the learner border rule. |
| H3.3-13 | Static | Blush surface and existing radii remain in the loaded and loading markup. |
| H3.3-14 | Manual | Skeletons share the compiled mobile columns, frame and typography slot dimensions. Compare the transition with real copy. |
| H3.3-15 | Static | Readiness handlers and artwork selectors still use the same element and lifecycle. Manual failure and slow-load checks remain. |
| H3.3-16 | Static | Existing reveal wrappers and entrance classes retained. Browser motion inspection remains. |
| H3.3-17 | Static | Existing reduced-motion rules retained and isolated motion contracts pass. |
| H3.3-18 | Manual | Scoped classes and transparent border retain existing geometry from 640px. Compare rendered baselines. |
| H3.3-19 | Static | Admin variants retain their border and class paths. Public and auth markup is outside the change. |
| H3.3-20 | Static | Diff limited to hero, skeleton, test and documentation files. |

## Verification scope

The 43 focused Node checks in `skeleton-system.test.ts`, `learner-style-compliance.test.ts` and `subjects-v3.test.mjs` passed. They include Tailwind utility compilation, skeleton contracts, asset geometry and the existing artwork observer fallback. Direct inspection verified all nine source PNG alpha boxes and 54 representative mobile fit calculations. TypeScript, focused ESLint and `git diff --check` passed. The browser expectations were updated for a separate authorized run.

## Manual responsive verification

| Width | Inspect |
| --- | --- |
| 320px | Minimum type, unbroken text, no art crossing or clipping |
| 375px | Portrait mascot scale and balanced columns |
| 390px and 393px | Standard and contextual parity, loading transition |
| 430px | Upper fluid sizing and proportional mascot fit |
| 639px | Last mobile layout, side padding and natural copy expansion |
| 640px | Wider typography, original inset and 60:40 layout restored. Dashboard keeps its distinct minimum height. |
| 768px | Tablet layout and Dashboard’s first height step |
| 1024px | Wider typography and the existing non-Dashboard height step |
| 1440px and 1920px | Desktop typography, original mascot framing, borderless surfaces and Dashboard’s desktop height step |

At each mobile width compare Dashboard’s wide pose, Review’s tall pose, a contextual subject or topic and a form or import screen. Exercise a long personalized greeting, dynamic names, long unbroken strings, increased browser text size and optional metadata. Check the art during entry, after entry, under reduced motion, and when the image fails or resolves late. Compare skeleton and loaded positions and confirm calendar and artwork readiness still resolve together on Dashboard. At wider widths compare against the existing layout and check an Admin and public page to confirm isolation.

Mobile fitting uses size container units supported by the application’s modern CSS stack. Source checks cover the geometry and alpha values, while image optimization, subpixel boundaries, browser text scaling and real loading transitions require manual acceptance.
