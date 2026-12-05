# Public homepage assets and composition

The Home page uses the six original illustrations in `public/landing/home/`. Keep their supplied artwork and colors unchanged.

## Cinematic cover

- `hero.png` is the original full-bleed cover artwork. Desktop uses it behind the left-aligned copy; tablet and mobile place the artwork in a dedicated region below the copy and actions.

## Editorial sections

- `product.png` appears in the image-left product spread at its original 4:3 ratio.
- `1 organize.png`, `2 practice.png`, and `3 progress.png` appear in order in the alternating How It Works chapters. On mobile, each image precedes its chapter copy.
- `cta-mascot.png` is bottom-aligned in the final invitation panel, after copy and action on mobile.

The page uses the original `#FFF9FC` / `#FFE8EF` / `#F8769C` token hierarchy, a single inset content surface, and existing motion utilities. Do not add generated artwork, alter source images, or crop meaningful artwork without manual visual review.

## Frame and image sizing

The V2.5 frame uses equal 10px mobile, 16px tablet, and 20px desktop outer gutters and top spacing. Hero and floating surface share the same uncapped width; a centered 1600px inner content grid with responsive horizontal padding aligns hero copy, sections, and footer directory. Image `sizes` hints derive from the corrected frame and content-grid tracks. `hero.png` measures 1672×941 (approximately 16:9); desktop displays it at its native aspect ratio and the floating surface overlaps the lower artwork by 48/32/20px at desktop/tablet/mobile. Keep any obscured lower details nonessential. Tablet/mobile artwork stays contained in its dedicated region.

`cta-mascot.png` measures 1254×1254. Its nontransparent alpha bounds run from `(0,0)` to `(1235,1253)`, reaching the bottom image edge; the CTA image region therefore has no bottom padding and can anchor the artwork directly to the panel edge without scaling distortion or negative offsets.
