# Abii Design System v1.1 — Official Visual Standards

This document is the implementation reference for Abii’s visual language. The `/design-system` route is the working component showcase. The Phase 01 learner palette is scoped to the authenticated learner workspace; Admin keeps its own theme and public pages remain outside that learner scope.

## 1. Design intent

Abii should feel soft, minimal, modern, premium, and aligned with its friendly otter mascot. The interface supports learning without competing with it: warm neutral page backgrounds, white content surfaces, pale blush support surfaces, and a restrained pink accent.

Use the 60–30–10 balance as a visual guideline. It describes relative visual weight, not a requirement that every component use all three colors. Keep semantic colors for actual status feedback. Avoid decorative gradients, unrelated colors, and effects that do not help hierarchy or interaction.

## 2. Official color tokens

### Brand and surfaces

| Token | Value | Intended use |
| --- | --- | --- |
| `--background` | `#FFF9FC` | Main page background (about 60%) |
| `--dashboard-frame` | `#FFF4F8` | Supporting structural color for the outer admin dashboard canvas; not an additional brand accent |
| `--secondary-surface` | `#FFE8EF` | Hero and supporting blush surfaces (about 30%) |
| `--primary` | `#F8769C` | Primary CTA and brand accent (about 10%) |
| `--surface` | `#FFFFFF` | Cards, fields, and dialog surfaces |
| `--border` | `#E8DDE1` | Borders and dividers |
| `--surface-hover` | `#FFF1F5` | Subtle hover surface |
| `--surface-selected` | `#FFE8EF` | Selected navigation and active surfaces |

### Text

| Token | Value | Intended use |
| --- | --- | --- |
| `--foreground` | `#30262B` | Primary text and headings |
| `--muted` | `#6F5964` | Supporting text and descriptions |
| `--primary-foreground` | `#FFFFFF` | Text on the filled brand button, per approved styling |

### Primary action states

| Token | Value |
| --- | --- |
| `--primary` | `#F8769C` |
| `--primary-hover` | `#EC658D` |
| `--primary-active` | `#D9547D` |

### Semantic statuses

| Status | Base | Background | Text |
| --- | --- | --- | --- |
| Success / Correct | `#69CFA5` | `#EAF8F0` | `#245E45` |
| Warning | `#F2C66A` | `#FFF7E5` | `#775315` |
| Error / Wrong | `#F07875` | `#FFF0EF` | `#8A3535` |
| Info | `#F8769C` | `#FFF1F5` | `#30262B` |

Use base colors for borders, icons, and status marks; pair backgrounds with the darker text colors. Success describes a successful operation or progress state; Correct describes a quiz response. Error describes a failure; Wrong describes an incorrect quiz response. Info uses the brand accent. The specified text/background pairs have calculated WCAG contrast ratios of 6.95:1 (success), 6.49:1 (warning), 7.18:1 (error), and 13.32:1 (info), meeting WCAG AA for normal text. These ratios do not apply when the base color is used for text. Always pair color with a label, icon, or explanatory message. Do not use semantic colors decoratively.

## 3. Typography

- Use **Onest** as the interface typeface, already configured as the project’s `font-sans`.
- Use the configured brand display face only where the existing wordmark calls for it; do not use it for long passages.
- Use clear hierarchy: bold, compact headings; regular body copy with comfortable line height; small uppercase labels only for short section markers.
- Prefer `--foreground` for headings and key labels, and `--muted` for supporting content.
- Do not reduce body copy to tiny sizes to fit a layout. Reflow content at narrow widths.

## 4. Layout and surfaces

- Keep page backgrounds warm and quiet (`#FFF9FC`). Standard hero sections use `#FFE8EF`.
- Use `--dashboard-frame` (`#FFF4F8`) only for the outer canvas surrounding the admin dashboard frame. Keep the inner workspace on `--background`; this supporting structural neutral is separate from the 60–30–10 brand balance.
- Use white cards with subtle `#E8DDE1` borders. Shadows should stay faint and support elevation rather than decoration.
- Use blush surfaces for selected navigation, small callouts, and secondary panels; leave generous whitespace between major groups.
- Preserve a readable content width and adapt columns to available space. At narrow viewports, stack side-by-side content and keep controls usable without horizontal scrolling.
- Use the existing rounded component language consistently. Avoid adding unnecessary nested borders or cards inside cards.

## 5. Buttons and interaction states

- Use the shared `Button` component and its `primary`, `secondary`, `outline`, `ghost`, and `danger` variants for standard actions; do not duplicate action-button classes in individual screens. Use `buttonClassNames` for links that need button styling while preserving link semantics.
- Primary CTA: `#F8769C`, white foreground, `#EC658D` on hover, and `#D9547D` while pressed.
- Secondary: `#FFE8EF` surface and `#F8769C` text/icons; hover uses `#FFF1F5` with `#EC658D` text; pressed uses `#FFE8EF` with `#D9547D` text.
- Outline: white surface, `#E8DDE1` border, and `#F8769C` text/icons; hover uses `#FFF1F5`, pink border, and `#EC658D` text; pressed uses `#FFE8EF` and `#D9547D` text.
- Ghost: transparent at rest with `#F8769C` text/icons; hover uses `#FFF1F5` with `#EC658D` text; pressed uses `#FFE8EF` with `#D9547D` text.
- Destructive actions keep semantic intent in code but use brand outline/ghost styling at entry points and brand primary styling for explicit confirmations. Semantic error colors are reserved for actual error feedback.
- Checkboxes use a white unchecked surface with a neutral border. Checked state uses a solid `#F8769C` fill and a white checkmark. Keep hover border, visible focus ring, and a distinct disabled state.
- Disabled controls should be visibly inactive and should not respond to pointer input. All interactive controls need a visible keyboard focus state, useful hit area, and clear accessible name.

### Contrast limitation

White text on `#F8769C` and `#F8769C` text on white or pale blush surfaces are approved visual treatments, but do **not** meet WCAG AA contrast for normal-sized text. This is a known limitation in the finalized palette, not a claim of compliance. Keep the chosen palette as approved, avoid extending it to long copy, and retain visible focus rings and clear labels/icons. Do not silently substitute another brand color.

## 6. Forms and validation

- Fields use a white surface, neutral border, primary text, and muted placeholder/supporting text.
- Focus changes the border and adds a visible ring using the brand interaction color.
- Disabled fields are clearly inactive.
- Validation errors use `--error-bg` and `--error-text`, plus `aria-invalid` and a programmatic description where appropriate. Do not communicate errors by border color alone.
- Associate every visible label with its control. Keep helper and error copy close to the field it explains.

## 7. Navigation, cards, and progress

- Selected navigation uses `--surface-selected` with a readable text treatment; hover uses `--surface-hover`.
- Cards use `--surface`, `--border`, and primary/secondary text tokens. Keep card actions easy to distinguish.
- Progress uses the primary brand color on a pale blush track and exposes a meaningful accessible label and current value.
- Focused learning content should remain the strongest element in a study flow.
- Notification rows share a white reading surface, primary-colored category icons on the secondary blush surface, and naturally wrapping titles and messages in the inbox and dropdown. Unread rows use a semibold title, an accessible unread label, and a dot in a reserved trailing column. Use the whole row as the link or read action and reserve interactive blush for hover and press.

### Learner pagination

Authenticated learner pages use `components/ui/learner-pagination.tsx` for controlled pagination presentation. The Editorial Footer keeps the current page and visible item count left-aligned, with equal 44px Previous and Next icon controls at the right. It uses the white card surface, semantic top border, foreground semibold page label, muted 12px count, white outlined Previous control, and blush Next control with the primary accent. Native disabled controls keep their dimensions and neutral disabled treatment; pending navigation disables both controls and leaves the footer geometry in place. The component provides a labeled navigation region, named controls, visible focus, and a polite page/item-count announcement. Mobile layouts preserve the left/right composition when possible and allow supporting text to wrap. `LearnerPaginationSkeleton` mirrors this footer arrangement.

Pagination remains a controlled presentation component: each consuming page supplies its current page, visible item count, navigation availability, pending state, and callbacks. Consumers own data retrieval, page size, cursor history, mutation handling, and any authoritative totals; never fabricate a total. The Notification Center uses six rows per page through its existing forward-cursor API and stores server-issued cursor boundaries for previous-page requests. This page size applies to the Notification Center.

## 8. Feedback and dialogs

- Loading communicates status to assistive technology and should not block more content than necessary.
- Empty states explain what is absent and, when useful, provide a next action. The mascot can add personality without replacing the message.
- Errors should state what happened and offer a recovery path when one exists.
- Toasts use semantic status palettes, a status label/icon, and readable message text. They pause when users interact with them and provide a dismiss control.
- Dialogs use a blush header, white content surface, clear title and description, visible focus, keyboard dismissal when safe, and a deliberate action hierarchy. Destructive confirmations use brand primary styling while retaining their alert semantics and safeguards.

## 9. Mascot and imagery

- Use the existing Abii mascot assets for the established states: welcome, correct, wrong, review reminder, complete, and empty.
- Keep mascot art supportive and secondary to the task. Do not recolor or replace approved original artwork to simulate semantic feedback.
- Provide useful alternative text when the image conveys meaning. Decorative art should use empty alternative text.

## 10. Motion and accessibility

- Keep animation short and purposeful. Honor `prefers-reduced-motion`; decorative motion should stop or simplify for users who request reduced motion.
- Do not rely on color alone for success, warning, error, selection, or progress.
- Preserve keyboard navigation and visible focus. Dialogs must manage focus and return it when closed.
- Maintain semantic HTML, accessible names, readable text, and appropriate status announcements.
- Recheck contrast when changing any token pairing. The primary-button white-text limitation above is the documented exception.

## 10.1 Public landing pages

The public 60–30–10 color system applies to Home, Features, About, Blogs, and Support. `/landing-concept`, authenticated Learner and Admin surfaces, and Authentication pages are outside this scope.

- Main page and navbar backgrounds use `--background` (`#FFF9FC`), including the mobile navigation drawer. Standard cards, fields, and modal content use `--surface` (`#FFFFFF`) with `--border` (`#E8DDE1`).
- Hero sections, supporting panels, CTA sections, and the footer use `--secondary-surface` (`#FFE8EF`). Keep existing artwork and its colors unchanged.
- Use `--foreground` (`#30262B`) for headings and primary copy, `--muted` (`#6F5964`) for supporting copy, and `--primary` (`#F8769C`) for wordmarks, heading emphasis, active navigation, selections, and brand interactive states.
- Filled primary buttons use `--primary` with white text, `--primary-hover` (`#EC658D`) on hover, and `--primary-active` (`#D9547D`) while pressed. Secondary, outline, and ghost actions use brand-accent text and the shared surface tokens.
- Forms, quiz demonstrations, feedback, and toasts use the existing success, warning, error, and information tokens for real status states. Pair status colors with labels, icons, or explanatory text.
- The shared public navbar overlays hero artwork transparently, then transitions to `--background` with a subtle `--border` bottom edge after scrolling. Its content follows the 1120px grid; the bar is 88px/68px on desktop and 72px/64px on mobile before/after scrolling. Active links use foreground text and a restrained primary underline. Below 768px the shared navbar shows the brand and menu trigger, with Login and Get Started in the drawer. All five public landing pages use the framed adaptive pill described below.
- The shared footer continues the `--secondary-surface` foundation below a `--background` main surface with a 32px desktop and 20px mobile lower corner radius. Its 1120px grid uses 6:3:3 desktop columns; mobile places branding above two navigation columns and the legal row. Use 64px desktop and 40px mobile vertical padding; the floating homepage uses 48px tablet padding and a 1600px content grid.
- Remove decorative gradients and unrelated landing UI colors. Preserve layout, type, button geometry, artwork, screenshots, motion, reduced-motion behavior, responsive behavior, accessibility, SEO, routes, and functionality.

The documented contrast limitation for white text on `#F8769C` and `#F8769C` text on white or pale blush surfaces remains in effect for these public pages. It is an approved brand treatment, not an assertion of WCAG AA compliance; use it for concise actions or brand emphasis rather than long copy. Retain visible keyboard focus and clear text labels/icons.

### Floating editorial homepage

**V2.5 supersedes V2.4 homepage frame spacing.** The Home page uses a continuous `--secondary-surface` outer frame that merges into Footer A. The inset cinematic cover and overlapping `--background` content surface share identical full-width boundaries inside fixed responsive outer gutters: 10px mobile, 16px tablet, and 20px desktop. Use equal top, left, and right spacing. Neither outer surface is width-capped. A centered content grid uses `max-width: 1600px`, with 20px mobile, 32px tablet, and fluid 48–80px desktop horizontal padding. Align hero copy, Product Spread, Why Abii, How It Works, CTA, and footer contents to this grid; avoid nested max-width wrappers or duplicated padding. Keep the 28/24/20px hero radii, 32/28/24px content radii, and actual 48/32/20px artwork-to-content overlap at desktop/tablet/mobile breakpoints (1024px and 768px).

Use 64/48/40px section spacing and 32/24/20px grid gaps. `hero.png` is 1672×941 (approximately 16:9). Preserve that ratio with `object-contain`; do not add compensating hero bottom padding. The content surface overlaps 48/32/20px of the lower artwork at desktop/tablet/mobile; only nonessential lower illustration details may be covered. Tablet/mobile retain a content-driven copy-first layout and contained lower artwork. Product and chapter images remain 4:3 and use sizes matching their responsive grid tracks. The centered manifesto uses 56/40/28px padding and a maximum 640px supporting-copy width. How It Works uses three equal alternating image/copy chapters and the existing 4:3 `1 organize.png`, `2 practice.png`, and `3 progress.png` illustrations; mobile places each image before its chapter copy. Dividers have chapter spacing on both sides. Number markers use `--primary` with `--primary-foreground`, with concise category labels in `--primary`. The final blush invitation uses a 60:40 text/mascot composition, 320px desktop and 280px tablet minimum heights, 48px desktop text padding, and natural mobile height/order. Its mascot is unpadded at the panel bottom; source `cta-mascot.png` is 1254×1254 with alpha bounds `(0,0)–(1235,1253)`, so visible art reaches the image's bottom edge.

**V3.1 supersedes the hero and Product composition/type values above.** The homepage hero heading is a single H1 with two unbroken lines (“Learn a little.” and “Remember a lot.”), weight 700, 1.05 line-height, and -0.04em tracking. Use container-aware Onest sizing within 30–40px mobile, 44–56px tablet, and 64–80px desktop ranges. Keep hero heading-to-description spacing at 16/20/24px and description-to-actions spacing at 24/24/28px (mobile/tablet/desktop); retain hero artwork, ratio, placement, copy, actions, and entry timings.

**V3.2 supersedes Product body copy and How It Works description typography.** Product and How It Works descriptions use 14/16/18px body text (mobile/tablet/desktop), line heights 1.65/1.7/1.7, and 12/14/16px paragraph gaps. Product has three paragraphs and a text-style `--primary` link with a subtle underline interaction and visible keyboard focus; its existing anchor destination and 20/20/24px description-to-link spacing remain. Each How It Works chapter has two semantic paragraphs. Chapter headings use 22/26/32px (mobile/tablet/desktop). Keep the V3.1 Product Masthead geometry, responsive image grid, content, illustrations, and reveal behavior. All other homepage section type and composition values above remain in force.

**V3.3 supersedes the previous manifesto treatment and final CTA typography.** The manifesto is open on the main `--background` surface, separated by a subtle `--border` top divider. Its muted eyebrow precedes one two-statement H2; use 40/64/96px mobile/tablet/desktop targets with fluid container-aware sizing, weight 700, line heights 1.1/1.08/1.05, and tracking -0.035/-0.04/-0.045em. Eyebrow type is 13/14/16px with 16/20/24px separation from the heading. Supporting copy uses two paragraphs in the lower-right five-column desktop region, an asymmetrical tablet placement, and a natural mobile stack. Use 28/40/64px vertical padding, 15/16/18px supporting copy, 1.65 line-height, 12/14/16px paragraph gaps, and 20/24/32px separation from the heading. Do not add a rule or decoration below the heading. The final CTA retains its blush 60:40 panel and bottom-aligned mascot, with 20/32/48px text padding, 32/40/56px heading type, pink emphasis on “here.”, and 16/17/20px description type at 1.65 line-height. Heading-to-description spacing is 12/14/16px and description-to-action spacing 20/24/24px (mobile/tablet/desktop). Keep the existing primary registration action, 120ms reveal sequencing capped at 240ms, responsive order, and content-driven mobile height.

**V3.4 supersedes the previous homepage hero artwork layout.** Use responsive `<picture>` sources with optimized `getImageProps` source sets: `hero-mobile.png` (626×939) below 768px, `hero-tablet.png` (1252×939) at 768–1023px, and `hero.png` (1672×941) from 1024px. The hero overlays live copy over the artwork layer, uses 100svh-based minimum sizing adjusted for the 10/16/20px mobile/tablet/desktop outer frame, and retains natural content expansion. Preserve each source's proportions with contained artwork when viewport and artwork ratios differ; use orientation-specific focal positions to keep the composition intact. Mobile copy sits upper-left, tablet copy remains in its upper-left text-safe region, and desktop retains its established centered-left composition and 80px heading target. Keep the two-line H1 and original actions, copy, routes, navbar overlay, outer frame, content overlap, and all other homepage sections unchanged. The mobile/tablet artwork coverage, crop/focal placement, and text fit require manual browser inspection at the specified widths and orientations.

The homepage may opt into the adaptive floating navigation pill and homepage-specific Footer A grid alignment. On scroll the centered pill is capped at 1200px, sits 16px from the desktop top edge, and uses the `--background` fill, `--border`, a restrained shadow, and a 300ms transition. The pill has 24/16/12px desktop/tablet/mobile horizontal padding and 12/10/8px vertical padding; allow its height to grow around the accessible controls. Apply these states to the inner pill only; keep the fixed outer header transparent. Mobile uses a compact responsive pill and retains the accessible drawer. About, Features, Blogs, and Support also use these opt-ins. The landing concept, Authentication, Learner, and Admin retain their existing layouts. Keep original artwork colors intact; the portion under the overlap and responsive composition, navbar readability, and mascot alignment still require manual browser inspection.

### Floating editorial About V1.2

About uses Home's adaptive navbar, Footer A, and 1600px editorial grid. Desktop/tablet/mobile geometry uses 20/16/10px outer gutters, 28/24/20px hero radii, 48/32/44px overlap, and 32/28/24px editorial radii. The shared grid uses 48 to 80px / 32px / 20px inner gutters. One editorial surface contains Purpose, Beliefs, and the invitation, with 64/48/32px vertical padding and 112/80/56px between sections.

The cinematic cover selects the 1672 by 941px desktop image at 1280px, the 1252 by 939px tablet image from 768px, and the 626 by 939px mobile image below 768px. The desktop and tablet frames use 16:9 and 4:3 baselines, and the mobile minimum follows Home's `clamp(520px, 75svh, 680px)`. The supplied mobile crop already cuts off the mascot on the right and places its head high in the image. The quiet upper text region and lower mascot placement require revised mobile artwork.

Purpose uses one masthead and divider above the two narrative paragraphs, with equal columns from 44rem of editorial width and stacked paragraph spacing of 20/16/14px. Beliefs uses a five/seven-column desktop grid and a 40:60 tablet split from 48rem of editorial width, with 32/24/20px between beliefs. Stacked layouts use horizontal dividers. The blush invitation uses a 60:40 grid from 44rem of available editorial width, 320/280px desktop/tablet minimums, and a bottom-aligned About mascot. Its mobile layout stacks the copy, registration action, and centered mascot.

The artwork fades in without zoom. Hero copy enters at 120/300ms, the Purpose divider and paragraphs at 0/120/240ms, the beliefs at 0/120/240ms, and the invitation heading, description, action, and mascot at 0/120/240/240ms. Existing motion primitives handle reduced motion, focus reveals, and viewport entry.

### Floating editorial Features V1.1

Features adopts the Home and About adaptive navbar, continuous Footer A, and 1600px editorial grid. Desktop/tablet/mobile use 20/16/10px outer gutters, 28/24/20px hero radii, 48/32/44px overlap, 32/28/24px editorial radii, 64/48/32px editorial vertical padding, and 112/80/56px section gaps. Workspace, Flashcard Creation, Review, Progress, and Achievements share one editorial surface. Achievements leads directly into the footer.

The optimized cinematic picture switches at 768px and 1280px. The source images measure 626 by 939px, 1252 by 939px, and 1672 by 941px. The compact cover retains the Home/About mobile minimum, while the tablet and desktop baselines are 4:3 and 16:9. The mobile source places the mascot across the copy region near the top. Revised mobile art is needed for reliable text-face separation within the full-bleed frame.

Workspace keeps one active chapter across the local index, screenshot, caption, counter, arrows, and viewer. Only the screenshot changes opacity over 160ms, with reduced-motion support. The flashcard diptych splits from a 62rem tablet content width. The open Review gallery shows three simultaneous figures, with one column below 44rem, two from 44rem, and three from 66rem of editorial width on tablet and desktop. The third figure centers at equal width in the two-column layout. Progress uses a full-width original screenshot and three insights from 58rem. Achievements shows the six official badges in order, with a three-column exhibition from 40rem and a 40:60 tablet split from 52rem. The desktop achievement split uses five and seven grid columns.

Original screenshots are contained at their intrinsic proportions, with subtle borders and 16/14/12px radii. Full-size viewing uses the native dialog and never changes the screenshot asset. The Workspace flashcards and Progress dashboard captures illustrate earlier layouts. The current learner implementation uses a named Flashcard Studio and a requirement-based Overall Mastery section. The captured screenshots remain approved editorial assets.

### Floating editorial Blogs V1.1

Blogs uses the Home, About, and Features adaptive navbar, continuous Footer A, and 1600px editorial grid. Desktop/tablet/mobile use 20/16/10px outer gutters, 28/24/20px hero radii, 48/32/44px overlap, and 32/28/24px editorial radii. One surface owns 64/48/32px vertical padding and the 112/80/56px gap between the featured masthead and the article-discovery region. The category index and archive sit together, and the archive leads directly into the footer.

The cinematic picture switches at 768px and 1280px. The mobile, tablet, and desktop images measure 626 by 939px, 1252 by 939px, and 1672 by 941px. The supplied mobile image places Abii high enough that the copy can cross the face on narrow screens. The featured photograph uses 16:10 on tablet and desktop to preserve the hands and notebook, and 5:4 on mobile. Archive photographs retain their 5:4 presentation.

The archive uses one column on mobile. At 768px and wider, it uses one column below 640px of editorial width, two from 640px, and three from 1000px. The five local category controls filter published regular articles, announce the derived count, and leave the featured story visible. Archive reveals stagger by column within a row, with a 240ms maximum and individual mobile entry.

The image-first Magazine Reader uses a centered native dialog on tablet and desktop and a full-screen native dialog below 768px. Its persistent toolbar sits above the only reader scroll region. A root scroll lock remains independent of the landing drawer's body lock. Deep links keep the existing article query parameter contract. Close uses browser Back only for verified entries pushed by the current page instance. Direct and invalid links are cleaned with replacement while preserving other query parameters and the hash. Each lazy body load has its own request identity, with body-only loading, error and retry states, and a success-only end indicator.

### Floating editorial Support V1.2

Support uses the shared adaptive navbar, Footer A, and 1600px editorial grid. Desktop/tablet/mobile retain 20/16/10px outer gutters, 28/24/20px hero radii, 48/32/44px overlap, 32/28/24px editorial radii, and 64/48/32px vertical padding. The conditional administrator notice sits below the cover with 32/24/20px spacing before Help Center. The open Help Center, full-width FAQ accordion, and integrated Contact Card use 112/80/56px major gaps. The Contact Card leads directly into the footer.

The hero selects 626 by 939px mobile, 1252 by 939px tablet, or 1672 by 941px desktop artwork at 768px and 1280px. The supplied mobile crop places the face high and close to the copy region. Revised mobile artwork is needed for reliable face and text separation.

Help Center uses a 30:70 workspace from 832px of usable width, with one selection shared by the native compact select and wider navigation. The FAQ accordion keeps its single-open behavior and 200ms transition. The Contact Card uses a 40:60 split at 864px of card content width. From 600px below that threshold on tablet, the blush header can place its copy and mascot side by side above the form. Mobile stacks the header, mascot, and form. Name and email share a row from 512px of inner form width on tablet and desktop.

The card uses one 1px structural border, one 1px seam, and 24/20/16px outer radii. Narrative top and side padding is 40/32/24px with no bottom padding. White form padding is 40/32/20px. The 1174 by 1204px transparent contact mascot has meaningful alpha bounds (112, 99) to (1062, 1204), measured at alpha 8/255 with exclusive right and bottom coordinates. A 950:1105 visible viewport sizes the original image at 1174/950 of that width and offsets its left edge by 112/950 of the width. Visible height caps are 300/220/144px and there is zero bottom offset because the meaningful art reaches the final row. The reveal animates opacity only.

## 11. CSS and Tailwind implementation

The base tokens are defined in `app/globals.css` and exposed as Tailwind v4 color utilities. Authenticated learner routes use `.learner-theme` and learner modal portals use a matching scoped theme so Admin and public pages keep their current styling. Prefer semantic utilities in components rather than raw hex values:

```tsx
import { Button, buttonClassNames } from "@/components/ui/button";

<main className="min-h-screen bg-background text-foreground">
  <div className="bg-dashboard-frame p-4">
    <div className="bg-background">
      <section className="rounded-2xl bg-secondary-surface">
        <div className="rounded-xl border border-border bg-surface p-5">
          <Button>Continue</Button>
          <Button variant="secondary">Secondary action</Button>
          <Button variant="outline">Cancel</Button>
          <Button variant="ghost">View details</Button>
        </div>
      </section>
    </div>
  </div>
</main>
```

For a navigational action that must remain an anchor, keep the link and share the button variant styles:

```tsx
<Link href="/admin/users" className={buttonClassNames({ variant: "outline" })}>View users</Link>
```

For status feedback, use the matching background and text tokens, and include an icon or label:

```tsx
<p className="rounded-xl bg-success-bg p-3 text-success-text">Saved successfully</p>
<p className="rounded-xl bg-warning-bg p-3 text-warning-text">Review this item</p>
<p className="rounded-xl bg-error-bg p-3 text-error-text">Could not save</p>
```

Legacy aliases (`--pink-soft`, `--pink-card`, `--pink`, `--pink-accent`, `--pink-primary`, and `--pink-active`) remain temporarily available because existing screens still consume them. New or touched UI should use the semantic tokens above; migrate aliases only as part of a deliberate screen update.

## 12. Admin Data Visualization Color Standards

Admin charts use one pink visualization family. These colors identify datasets; they do not communicate success, warning, or failure:

| Chart role | Value | Use |
| --- | --- | --- |
| Primary series | `#F8769C` | First or primary dataset; solid line |
| Secondary series | `#EC658D` | Second dataset; dashed line or patterned bars |
| Tertiary series | `#D9547D` | Third dataset; dotted line or differently patterned bars |
| Area fill | `#FFE8EF` | Line-chart area and donut remainder |
| Soft highlight | `#FFF1F5` | Patterned bar base |
| Chart labels | `#6F5964` | Axes and legends |
| Tooltip values | `#30262B` | Important values and tooltip text |
| Grid lines | `#E8DDE1` | Chart guides and separators |
| Chart surface | `#FFFFFF` | Tooltip and chart surface |

Keep series distinguishable with solid, dashed, and dotted line styles, line widths, and bar patterns alongside clear legends and tooltips. For more than three datasets, reuse the pink shades with additional patterns or markers; do not add new hues or make datasets visually identical. Donut charts use primary pink for the measured portion and pale blush for the remainder. Retention matrices use a pink intensity scale. Chart colors never replace explicit event labels or descriptions, and semantic status badges, alerts, and form feedback retain their success, warning, and error colors. Keep accessible chart names and keyboard inspection, and do not rely on color alone to convey meaning.

## 13. Rollout scope and admin theme

The v1.1 palette refinement changes the shared main background to `#FFF9FC` and adds `#FFF4F8` as the admin dashboard's outer frame canvas. The frame color is a supporting structural neutral, not an extra brand accent. The admin shell keeps the workspace, content wrapper, sidebar, and header on the main background; hero sections remain `#FFE8EF`, cards remain white, and dialogs keep white content surfaces. All eight dashboard routes inherit these shared shell values.

The admin dashboard uses `.admin-shell` scoped values that match Design System v1.1, while the global `--background` updates screens that already consume the shared token. Dialogs opened from inside the admin inherit the matching background token through the portal and retain white modal content. This color refinement does not change page layouts, chart data or calculations, APIs, business logic, authentication, or database behavior. When migrating another screen, replace local hard-coded colors with semantic tokens and check its behavior in that screen’s own theme.

## 14. Reference page

Visit `/design-system` to inspect the final palette, typography, button states, cards, form validation, semantic feedback, mascot states, flashcards, progress, loading and empty states, toasts, and dialogs. Interactive examples are functional and safe to explore; they do not submit data.

## 15. Abii V2 learner foundation (Phase 01)

- Follow the approved 60–30–10 hierarchy: main workspace `#FFF9FC`, blush support and hero `#FFE8EF`, and brand accent `#F8769C`. The outer learner frame is `#FFF4F8`; cards are white with `#E8DDE1` borders.
- Learner headings and body use `#30262B`; secondary copy uses `#6F5964`. Keep the existing Onest typeface. Every learner hero variant shares one heading scale: 40px desktop, 32px tablet, 24px mobile; weight 700; line-height 1.15/1.15/1.2; letter-spacing -0.03em/-0.025em/-0.02em. Eyebrows are 14px desktop/tablet and 12px mobile at weight 500. Descriptions are 16px desktop, 14px tablet, and 13px mobile at weight 400 and line-height 1.5. Brand emphasis inherits the same heading scale. All learner hero variants use `#FFE8EF` with `#E8DDE1` borders. Admin and public scopes retain separate typography.
- All authenticated learner hero sections must use a solid #FFE8EF background and contain only informational text and the official Abii mascot. Action buttons, decorative header icons, icon containers, gradients, decorative shapes, and graphical progress widgets must remain outside the hero.
- The shared learner hero minimum heights are 180px mobile, 240px tablet, and 280px desktop. Radius is 16px mobile and 20px above; content padding is 16px mobile, 24px tablet, and 32px desktop. Text and mascot use a shared 60/40 layout; the official mascot is bottom-right with 12/24/32px right inset and is sized from its visible alpha bounds so transparent PNG margins do not shrink the artwork. Target visible mascot height is about 85–90% on mobile and 88–90% above; width is constrained to prevent overlap. Longer content expands the hero naturally rather than clipping.
- Learner typography tokens live in `.learner-theme` in `app/globals.css`: eyebrow 14px / 12px at weight 600; descriptions 16px / 14px at weight 400; section headings 20px / 18px at weight 600; card headings 16px at weight 600; statistics 28px / 24px at weight 700; body and button labels 14px; form labels 14px at weight 500; helper text 12px. Use unitless line heights and allow content to wrap.
- Primary buttons use `#F8769C` with white text, `#EC658D` hover, and `#D9547D` pressed. Secondary, outline, and ghost variants use approved blush and neutral surfaces. Disabled actions remain visibly inactive.
- All learner destructive entry points use brand outline or ghost appearances. Explicit delete, remove, clear, and discard confirmations use brand primary styling. Preserve danger intent internally and retain existing confirmation text, typed confirmation, focus, pending guards, server validation, authorization, transactions, and errors. Admin consumers retain their existing appearance.
- Success / Correct uses `#69CFA5` / `#EAF8F0` / `#245E45`; warning uses `#F2C66A` / `#FFF7E5` / `#775315`; error / Wrong uses `#F07875` / `#FFF0EF` / `#8A3535`; Info uses `#F8769C` / `#FFF1F5` / `#30262B`. Preserve official badge artwork and rarity treatment.
- Analytical charts use `#F8769C`, `#EC658D`, and `#D9547D`, with `#FFE8EF` fills, `#6F5964` labels, and `#E8DDE1` guides. Keep series distinguishable by labels, patterns, and line styles.
- Keep existing animation definitions, wrappers, triggers, timings, easing, stagger, and reduced-motion behavior unchanged. Preserve page geometry, skeleton parity, and scroll ownership until the relevant phase.
- Avatar fallback uses the user's initial on an approved blush surface with brand accents; preserve uploaded profile images and their crop behavior.
- Learner question-type mastery indicators use fixed square dimensions with `rounded-full`, `shrink-0`, and centered equal-size icons: 28×28px compact shared pills, 36×36px large shared pills, and 32×32px Subjects indicators. Do not use minimum widths or horizontal padding that can distort their circular shape.
- **Global learner statistic cards use the branded Option B header.** Place the icon and label together in one vertically centered header row, then place the primary value directly below. Keep a shared header minimum height, value typography and top spacing, and supporting-copy position across a row. Allow labels and details to wrap on narrow screens. Use consistent card padding, equal responsive grid tracks, and equal row heights. Optional descriptions, progress, supplementary counts, and semantic status remain below the primary value; progress indicators stay below supporting copy. The standard shared component is `LearnerStatCard` in `components/ui/learner-stat-card.tsx`; use its matching skeleton for loading parity. Use its compact variant only where the surrounding layout is constrained. Preserve existing info triggers as header actions and keep them within the shared header geometry.
- For future learner layout work, use a 12-column desktop grid and a 4-column mobile grid, 24px desktop / 16px mobile page insets, and 16px / 12px gaps. Let content wrap naturally, avoid fixed-height clipping, preserve the established scroll owner, and maintain usable touch targets.
- White text on `#F8769C` is explicitly approved, but does not meet WCAG AA for normal-sized text. Do not claim conformance or silently substitute another brand color.
- Dashboard V2 uses a 12-column desktop workspace grid and four-column mobile grid, with four independent statistic cards followed by Today’s Review / Weekly Activity and My Subjects / Featured Badges. Dashboard mastery and counts reuse the established mastery service; subject total uses the complete owned-subject collection.
- Learner dialogs retain the shared `Modal` API and action variants. Their scrollable content uses a responsive 12-column desktop / four-column mobile grid with 16px / 12px gaps; learner-only footer actions use equal columns or one full-width column. The Admin modal appearance remains isolated.
- Approved learner references are under `docs/wireframes/learner-v2/`. Inspect only the SVGs for the current phase; never modify the approved reference package without explicit authorization.
- Use the root Playwright Test suite for learner browser regression: `npm run test:e2e:phase1`. It owns a loopback-only memory database and synthetic fixtures. The completed validation matrix and screenshot paths are indexed in `docs/ABII_V2_IMPLEMENTATION_LOG.md`.
# Learner implementation styling policy

Authenticated learner components use Tailwind v4 semantic utilities for ordinary presentation. Use `bg-primary`, `text-primary`, `text-foreground`, `text-muted`, `bg-background`, `bg-surface`, `bg-secondary-surface`, and `border-border` rather than literal palette values or legacy pink aliases. Default accents and active navigation resolve to `#F8769C`; pressed actions resolve to `#D9547D` only in the pressed state.

Keep learner component layout and responsive behavior in complete static class strings in TSX. The shared global stylesheet holds theme tokens and mappings, base behavior, protected animation/reduced-motion rules, and narrow technical exceptions such as native range control pseudo-elements. Runtime style values are permitted for data-driven dimensions and measured mascot crops. Learner changes in shared components must remain scoped so Admin and public consumers keep their own theme.

The native checkbox uses the shared `checkboxClassName` utility string for its semantic surface, border, brand checked fill, encoded white checkmark, hover, focus-visible, disabled, forced-colors, and 120ms state transition. It is shared with Admin and continues to resolve through existing theme variables. Dynamic progress widths, measured mascot/crop geometry, SVG/Canvas/chart rendering, confetti palette, and notification panel coordinates remain scoped runtime exceptions. The notification panel's mobile `!` position utilities override measured desktop inline coordinates at the mobile breakpoint. `npm run test:style-compliance` checks learner source rules and verifies synthetic violation detection.

### Subjects V3.6 workspace

Authenticated Subjects collection cards use [the approved V3.6 references](wireframes/learner-v3/subjects-v3.6/README.md). FC1.5, SC1.5, and TC2.7 use full-width, equal and fixed-count tracks with four wide desktop columns, adaptive smaller grids, 380px desktop minimum height, 24px desktop padding/gaps/radius, and semibold Onest titles. The opaque stepped folder pocket conceals both paper bottoms in loaded and skeleton cards. Subject metadata is inline, and Topic count and action stay horizontal. Use global pagination with eight folders, subjects, or topics and ten full-width editorial flashcard rows per page.

Keep the official mascot beside the text in the shared V3 contextual hero, the dedicated editor's single canvas and persistent Front/Back divider, and the existing editorial modal, readiness, and motion behavior. [V3.6 implementation and verification](subjects-v3.6-implementation.md)

White text on the approved `#F8769C` primary surface has a contrast ratio of approximately 2.60:1 and falls below WCAG AA text contrast thresholds.

#### Subjects V3.7.1 card interactions

Keep FC1.5, SC1.5, and TC2.7 borderless and shadow-free at rest. Fine-pointer hover applies a soft warm shadow and 4px lift. The folder papers lift and spread behind the opaque pocket, the Subject book tilts, and the Topic deck fans outward. The Folder link compresses its card on press, and the Open Subject and Open Topic links compress their buttons. Preserve the internal dividers and visible focus indicators. Touch uses native press feedback. Reduced motion keeps immediate color or shadow feedback. Collection skeletons use the shared borderless geometry without interaction styles. [Implementation and manual verification](subjects-v3.6-implementation.md#v371-borderless-cards-and-soft-elevation)

### Phase 08A local collection presentation

The learner sidebar tagline spans the expanded brand section and remains a single line. Dashboard My Subjects uses full-width editorial rows within its existing four-subject preview. Locally loaded collection consumers may reuse `components/ui/paginated-collection.tsx`, which slices after consumer filtering and sorting, hides its footer for one-page results, and clamps an obsolete page after the result count shrinks. Nested topic-folder instances remain mounted while collapsed to preserve independent page state. Approved local limits are 3 folders, 6 subjects (unfiled and subject-folder), 3 topics per folder or standalone topic folder, and 6 flashcards (Topic Detail and Subject Detail). These do not change the Notification Center's server-issued six-item cursor behavior or restrict statistics and study scopes.

Topic and subject flashcard management share the structured responsive `FlashcardStudioRows` presentation. Enumeration answers show up to three numbered entries plus a truthful remaining count; View Details continues to expose all answers and hints. Due Review Queue combines the four category counts and filter actions in one control group, preserves unclassified and incomplete-schedule warnings, and puts schedule explanation behind a native disclosure.


### Phase 08D learner hero content contract

Use the existing `AbiiPageHero` for learner routes, with a primary-pink eyebrow, one inline primary-pink heading accent, and one concise subheader. Subject and topic contexts use available entity names; Review Cycle copy remains purpose-driven and uses `review.png`. Preserve the text-and-official-mascot composition, existing geometry and motion, Onest typography, and the learner 60–30–10 palette. The approved accent on the hero surface has approximately 2.24:1 contrast and does not meet WCAG text contrast thresholds. Phase 08D remains incomplete pending the mobile geometry conflict and completion-state verification recorded in the implementation log.


### Phase 08E learning workspace

Nested learner pages use shared hierarchical breadcrumbs on desktop and an accessible 44px chevron-only parent control on mobile. Quiz completion uses an editorial filter region and descriptive action rows; Overall Mastery remains requirement-based with a responsive donut. Keep learner heroes and mascot geometry unchanged, and keep the learner main region as the intended scroll owner. Scroll reliability remains under investigation.


### Phase 08F editorial learner modals

Approved learner modal consumers opt into the shared editorial presentation. It uses a blush mascot header, a transparent 44px close target, a neutral scrollable body, and existing footer controls. Flashcard create/edit dialogs retain the original presentation. Transfer dialogs use selected-item context and From/To controls; badge details place real progress or completion information below the artwork and description columns. The approved accent has approximately 2.24:1 contrast on blush and white text approximately 2.60:1 on the accent; these combinations do not meet normal-text contrast thresholds.

### Adaptive Quiz Workspace V4.1

Quiz Session keeps one 8/4 desktop workspace row with natural-height question content and a bottom-aligned action group. On narrow screens the question precedes This Session and Next Up. A persistent, solid-color 40/60 guidance and feedback surface sits between the prompt and answer controls and uses the dedicated `/mascot/answer-feedback/{guidance,correct,wrong}.png` artwork. Guidance follows each rendered question type, including mixed sessions; graded answer content appears only after the authoritative result is present. Answer controls use soft background and blush selected surfaces, compact recessed inputs, circular option/index markers, and side-by-side True/False segments. Preserve radio keyboard semantics, grading states, and the existing quiz motion and submission flow.

### Adaptive Quiz Workspace V4.2

The feedback panel keeps a 40/60 split with 144px mobile and 192px desktop minimum heights. Text alone receives 16px or 24px padding. Center the measured mascot silhouette in its column and anchor the visible artwork to the panel bottom. Target 132px mobile and 178px desktop visible height, with proportional scaling when column width is limited.

Guidance uses an 18px mobile and 24px desktop instruction. Graded feedback emphasizes short answers at 24px or 30px and uses semantic success or error text. Long answers and inline enumerations use 15px or 16px. Standard and enumeration choices share centered letter, text, and 20px indicator regions. Graded letter circles stay white and untouched options keep the soft surface.

### Phase 02 Admin feedback

Admin actions use the shared root `ToastProvider` and `useToast()` at confirmed event-handler boundaries. Success follows a verified mutation; errors follow failed requests; warnings identify actionable conflicts or incomplete operations. Read-only navigation, filtering, and background refreshes do not toast. Keep field validation and detailed inline errors in place, using toasts as brief confirmation rather than a replacement. Short-lived session storage may carry a confirmed MFA, announcement, password-change, or sign-out result across a full-page redirect. The Admin shell consumes MFA and announcement notices only after server-side Admin access succeeds; the login screen consumes confirmed password-change and sign-out notices. These display hints never prove authentication. Emit once per action and avoid render-driven notifications. Toast text must not reveal account existence, roles, credentials, OTPs, tokens, confidential evidence, or recipient data; describe queued announcement work as queued, not delivered.

### Learning Analytics & Activity Refinement V2.3

Quiz Completion pairs a full-height results donut with stacked performance bars at the existing desktop breakpoint. Each actual attempted question type uses unrounded correct and incorrect proportions that sum to 100%. Displayed percentages are rounded. The chart uses a category-count minimum height and keeps filter tiles below the chart.

The Dashboard places Today’s Review and Study Calendar below the shared hero. At viewports of at least 1280px and Dashboard row widths of at least 650px, the cards occupy four and eight columns. Tablet and mobile cards stack. Tablet Review uses the T1 layout with the due count and flat category totals side by side. Actions sit below the information row or move to the right when a landscape card has at least 660px of inner width. Desktop Review uses a 76px regular-weight due count, a blush unit pill, flat category totals and bottom-aligned actions.

The Sunday-first Study Calendar labels all seven rows and displays up to six months, including the selected ending month. The measured plot width determines fractional square cells and a natural seven-row height, with 3px gaps on both axes. Windows of fewer than eight weeks cap cells at 56px to keep very short histories proportionate. Month labels begin at their actual week columns below the plot. The five activity colors for 0, 1, 2, 3–4, and 5+ completed sessions are #FFF9FC, #FFE8EF, #FBC9D9, #F9A2BD, and #F8769C. A 2px pink outline and anchored popover identify the selected date. The month/year picker and the date inspection control work by keyboard. The inspection control shares a wrapping footer with the intensity legend. Navigation starts in January of the account creation year and ends on the current study date. Study Days, Longest Streak, and Current Streak summarize all retained completions across calendar windows. History-clearing eligibility governs which records contribute.

The Dashboard initially shows the hero, Review, and Calendar skeletons together. After the layout, mascot, and first chart frame or error fallback settle, the paired desktop sections share a reveal trigger. Stacked sections use their own viewport entry with the same readiness gate.

Progress keeps both daily count series visible on one axis. The solid pink attempts line and dashed emphasized pink sessions line have separate area fills and share a date tooltip. The range control stays in the heading and period totals sit above the chart. The affected charts use a light Onest tooltip with a subtle border and 12px corners. The 6/6 and 8/4 layouts and their loading states stack naturally at narrower widths.

### Review Cycle V3 editorial workspace

All four Review pages align their main sections to the existing learner workspace. Use borderless white cards with 24/20/16px desktop, tablet, and mobile spacing, padding, and radii. Keep Onest, semantic internal dividers, visible focus, and restrained warm action elevation. Shared heroes keep their 280/240/180px desktop, tablet, and mobile minimum heights and official Review mascot.

Today’s Practice uses a 30:70 blush count and editorial content split. The tabbed Review workspace keeps queue categories in a single native horizontal scroll strip where needed. Setup uses a 5:7 configuration band where comfortable. Session uses a wide question canvas with collapsed details and the existing 40:60 feedback panel. Completion uses a white scorecard, three performance categories, a native question-list scroll region capped at 480/420/360px by viewport, and a single primary action in the last card. Keep Completion’s controls and count outside the scrolling region.

The [approved references](wireframes/learner-v3/review-cycle-v3/README.md) and [implementation notes](review-cycle-v3-implementation.md) record the current contracts and manual acceptance checks.

### Learner V3 interaction states

- Keep the workspace on `bg-background` and reading surfaces on `bg-surface`. Use `bg-secondary-surface` for committed selections and `bg-surface-hover` for subtle hover feedback. Preserve existing segmented controls, dashboard frame, skeletons, and editorial interactions with their approved surface treatment.
- Use the shared `learnerUnderlineState` for underlined learner controls in Subjects, Review Overview, Badges, and Notifications. Active labels and underlines use `text-primary` and `border-primary`. Inactive labels start at `text-muted`. Retain the visible underline and the control’s `aria-selected` or `aria-pressed` state. Both Notifications Mark all as read actions use `text-primary` through the shared notification layout.
- Review Setup keeps native radios, standalone primary icons, readable foreground counts, and borderless blush selection. Use a 2px offset outline with the official `primary-active` token for keyboard focus. Searchable library options distinguish the saved choice through blush and a checkmark, and the option navigated with arrow keys through an inset outline. These outlines take no layout space.
- Keep semantic success, warning, error, and info for user feedback, saved grades, and meaningful statuses. Preserve the chart and heatmap scales, badge artwork and rarity cues, and toast status treatments. The approved Progress editorial row uses `#B83D65` for hover text and inset keyboard focus and `#A33156` for pressed text. Those treatments retain readable contrast on the row’s white surface and are local to that interaction.
- The approved `#F8769C` accent has contrast of 2.60:1 on white, 2.51:1 on the main workspace, 2.38:1 on interactive blush, and 2.24:1 on the secondary blush. Active text and the Mark all as read label fall below the WCAG AA text contrast thresholds. The active underline also falls below 3:1 against these surfaces. This is a documented palette limitation. Keep concise labels, visible focus, and programmatic state.

### Profile V3.2.4

The [Profile implementation record](profile-v3.1-implementation.md#v324-balanced-account-grid) governs the authenticated Profile workspace. The 4:8 grid places Personal Identity and Account Verification on the left and Personal Information, Password & Security, and Delete Account on the right. Both account dialogs use the shared editorial modal.
