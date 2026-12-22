# Dashboard and Settings mascot framing V1

## Findings

The current Dashboard and Settings PNGs are both 1122 × 1402. The shared registry still described the earlier 1402 × 1122 Dashboard and 1122 × 1241 Settings canvases. The old desktop optical rectangles excluded nontransparent pixels in the current assets, including the top of the Settings artwork. The Settings desktop path also selected cover. The image dimensions, offsets and frame proportions therefore no longer described the source images. The exact appearance during animation and on devices remains unverified.

The current PNGs contain complete heads and ears in the inspected artwork. Both end at the lower torso at the canvas bottom. Settings has no visible gear and Dashboard has no waving hand in the current assets, so their alternative text describes Abii generally. The supplied PNG changes were left intact.

## Measurements

Bounds use left, top, right, bottom with exclusive right and bottom edges. Pillow measured alpha ≥1 for safety and alpha ≥128 for optical bounds. NumPy counted the optical pixels.

| Pose | Canvas ratio | Safety bounds | Safety frame ratio | Optical bounds | Optical area |
| --- | --- | --- | --- | --- | --- |
| Dashboard | 1122/1402 ≈ 0.8003 | 0, 3, 1121, 1402 | 1121/1399 ≈ 0.8013 | 95, 80, 1002, 1402 | 940747 |
| Settings | 1122/1402 ≈ 0.8003 | 0, 0, 1118, 1402 | 1118/1402 ≈ 0.7974 | 90, 77, 1002, 1402 | 973446 |

The frame removes only transparent canvas margins. Optical bounds remain available for calibration and do not clip these poses.

## Implementation

- `components/ui/learner-hero-layout.ts` holds the updated measurements and shared framing utilities. `abii-page-hero.tsx` and `main-page-skeletons.tsx` use the same grid, art region, frame and containment classes for these two routes.
- Mobile retains two equal in-flow columns, with a gap and safe artwork insets. Wider layouts use the existing 3:2 text/art split. The art cell uses size containment and the frame width is the minimum of available width, available height times the safety ratio, and a 260px height cap times that ratio. Height follows the frame ratio. Artwork aligns to the right and bottom of the inset region.
- The bottom-anchoring correction removes the former 16px bottom margin. Both source alpha envelopes reach the canvas bottom, so the shared art cell now aligns them with the hero's inner bottom edge. The 12px top inset and responsive right insets remain. At a 280px desktop hero height, the inner art region is approximately 266px tall, with the existing 260px artwork cap.
- Framed mascot entrances retain their opacity, timing, easing and synchronization with zero vertical translation, keeping the bottom boundary aligned during entry. Other heroes retain their existing motion. Copy can expand the hero when needed.
- The Dashboard skeleton retains its placeholder and Settings retains its artwork. Both share the loaded frame geometry. Other hero variants retain their previous paths. The two page components only update alternative text.

## Verification

Focused Node tests cover source dimensions, frame offsets, proportional scaling, shared skeleton classes, and width/height constraints across 320–1920px viewport scenarios with representative sidebar deductions. Type checking and focused lint are recorded with the handoff. These checks establish geometry, not rendered acceptance.

Manual acceptance remains pending for actual text wrapping, zoom, rounded-corner clearance, entrance animation, reduced motion, and slow or failed image loading. Browser, server, database, build and deployment execution were excluded.
