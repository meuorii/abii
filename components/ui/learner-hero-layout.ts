import type { CSSProperties } from "react";

export const learnerHeroLayout = {
  // Retain the one-pixel inset at wider widths for the legacy height and anchor calculations.
  border: "border-transparent max-sm:border-0",
  grid: "max-sm:min-h-[180px] max-sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] max-sm:gap-x-2 max-sm:pl-3 max-sm:pr-1.5",
  copy: "max-sm:col-start-1 max-sm:row-start-1 max-sm:min-w-0 max-sm:gap-1.5 max-sm:px-0 max-sm:py-4 max-sm:[overflow-wrap:anywhere]",
  // Size containment keeps artwork out of the grid's intrinsic row sizing.
  // The extra 3px inside the art column protects the rounded corner even when the frame fills the cell.
  art: "max-sm:static max-sm:col-start-2 max-sm:row-start-1 max-sm:mt-2 max-sm:mb-0.5 max-sm:min-w-0 max-sm:justify-start max-sm:pr-[3px] max-sm:[container-type:size]",
  frame: "max-sm:h-auto max-sm:shrink-0 max-sm:[--hero-mobile-frame-width:min(100cqw,calc(100cqh*var(--hero-mobile-art-ratio)),var(--hero-mobile-optical-width))] max-sm:w-(--hero-mobile-frame-width) max-sm:ml-[clamp(0px,calc(50cqw-var(--hero-mobile-frame-width)*var(--hero-mobile-optical-center)),calc(100cqw-var(--hero-mobile-frame-width)))] max-sm:[aspect-ratio:var(--hero-mobile-art-ratio)]!",
  entrance: "max-sm:[--hero-art-enter-y:-6px]",
  image: "max-sm:left-(--hero-mobile-image-left)! max-sm:top-(--hero-mobile-image-top)! max-sm:h-(--hero-mobile-image-height)! max-sm:w-(--hero-mobile-image-width)! max-sm:object-contain",
  eyebrow: "max-sm:text-(length:--hero-mobile-eyebrow)",
  heading: "max-sm:[&_.abii-hero-heading]:text-(length:--hero-mobile-heading) max-sm:[&_.abii-hero-heading]:text-wrap",
  description: "max-sm:text-(length:--hero-mobile-description)",
  eyebrowBar: "max-sm:h-[calc(var(--hero-mobile-eyebrow)*1.35)] max-sm:max-w-full",
  headingBar: "max-sm:h-[calc(var(--hero-mobile-heading)*1.2)]",
  descriptionBar: "max-sm:h-[calc(var(--hero-mobile-description)*1.5)]",
} as const;

// Dashboard and Settings keep the art in its own grid cell at every width.
export const framedHeroLayout = {
  grid: "grid-cols-[minmax(0,3fr)_minmax(0,2fr)] max-sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] max-sm:gap-x-2 max-sm:pl-3",
  copy: "col-start-1 row-start-1 max-sm:gap-1.5 max-sm:px-0 max-sm:py-4 max-sm:[overflow-wrap:anywhere]",
  art: "pointer-events-none relative col-start-2 row-start-1 mt-3 mr-3 mb-0 flex min-h-0 min-w-0 items-end justify-end [container-type:size] sm:mr-6 lg:mr-8",
  frame: "relative shrink-0 w-[min(100cqw,calc(100cqh*var(--hero-safe-ratio)),calc(260px*var(--hero-safe-ratio)))] aspect-(--hero-safe-ratio)",
  image: "absolute max-w-none object-contain object-bottom",
  entrance: "[--hero-art-enter-y:0px]",
} as const;

export function hasFramedHeroArtwork(src: string) {
  return src === "/dashboard-hero/dashboard.png" || src === "/dashboard-hero/settings.png";
}

export function framedHeroArtStyle(src: string): CSSProperties {
  const frame = getLearnerHeroMascotFrame(src);
  const [width, height] = frame.aspectRatio.split(" / ").map(Number);
  return { "--hero-safe-ratio": width / height } as CSSProperties;
}

type Bounds = readonly [number, number, number, number];
type Measurement = { safety: Bounds; optical: Bounds; opticalArea: number };

// Exclusive right and bottom edges. Safety uses alpha >= 1 and optical uses alpha >= 128.
export const mobileMascotMeasurements: Readonly<Record<string, Measurement>> = {
  "/dashboard-hero/dashboard.png": { safety: [0, 3, 1121, 1402], optical: [95, 80, 1002, 1402], opticalArea: 940747 },
  "/dashboard-hero/my-subjects.png": { safety: [0, 0, 1122, 1268], optical: [130, 84, 1056, 1268], opticalArea: 846801 },
  "/dashboard-hero/review.png": { safety: [0, 0, 1108, 1402], optical: [130, 138, 1034, 1402], opticalArea: 867557 },
  "/dashboard-hero/progress.png": { safety: [0, 0, 1122, 1284], optical: [43, 83, 1061, 1284], opticalArea: 901622 },
  "/dashboard-hero/badges.png": { safety: [0, 23, 1208, 1254], optical: [101, 128, 1132, 1254], opticalArea: 816473 },
  "/dashboard-hero/settings.png": { safety: [0, 0, 1118, 1402], optical: [90, 77, 1002, 1402], opticalArea: 973446 },
  "/dashboard-hero/profile-hero.png": { safety: [0, 25, 1094, 1402], optical: [30, 104, 1089, 1402], opticalArea: 936613 },
  "/dashboard-hero/complete.png": { safety: [0, 21, 1166, 1191], optical: [79, 105, 1125, 1191], opticalArea: 827721 },
  "/dashboard-hero/notifications.png": { safety: [0, 63, 1100, 1402], optical: [50, 97, 1014, 1402], opticalArea: 994129 },
};

// Notifications has the largest attainable silhouette area among active hero poses at 393px.
// Its reference scale is height-bound at 170px of artwork space.
const reference = mobileMascotMeasurements["/dashboard-hero/notifications.png"];
export const mobileMascotOpticalTarget = 170 * Math.sqrt(reference.opticalArea) / (reference.safety[3] - reference.safety[1]);

export function learnerHeroMobileArt(src: string, width: number, height: number): CSSProperties {
  const measurement = mobileMascotMeasurements[src];
  const [left, top, right, bottom] = measurement?.safety ?? [0, 0, width, height];
  const artWidth = right - left;
  const artHeight = bottom - top;
  return {
    "--hero-mobile-art-ratio": artWidth / artHeight,
    "--hero-mobile-optical-width": measurement ? `${mobileMascotOpticalTarget * artWidth / Math.sqrt(measurement.opticalArea)}px` : "100cqw",
    "--hero-mobile-optical-center": measurement ? ((measurement.optical[0] + measurement.optical[2]) / 2 - left) / artWidth : 0.5,
    "--hero-mobile-image-left": `${-left / artWidth * 100}%`,
    "--hero-mobile-image-top": `${-top / artHeight * 100}%`,
    "--hero-mobile-image-width": `${width / artWidth * 100}%`,
    "--hero-mobile-image-height": `${height / artHeight * 100}%`,
  } as CSSProperties;
}

// Alpha bounds are measured from the approved PNGs; crop only their transparent margins.
const mascotFrames: Record<string, { width: number; height: number; alpha: readonly [number, number, number, number]; fit?: "contain" | "cover" }> = {
  "/dashboard-hero/dashboard.png": { width: 1122, height: 1402, alpha: [0, 3, 1121, 1402], fit: "contain" },
  "/dashboard-hero/my-subjects.png": { width: 1122, height: 1268, alpha: [130, 84, 1056, 1268] },
  "/dashboard-hero/review.png": { width: 1122, height: 1402, alpha: [130, 138, 1034, 1402] },
  "/dashboard-hero/progress.png": { width: 1122, height: 1284, alpha: [43, 83, 1061, 1284] },
  "/dashboard-hero/badges.png": { width: 1254, height: 1254, alpha: [101, 128, 1132, 1254] },
  "/dashboard-hero/settings.png": { width: 1122, height: 1402, alpha: [0, 0, 1118, 1402], fit: "contain" },
  "/dashboard-hero/profile-hero.png": { width: 1122, height: 1402, alpha: [30, 104, 1089, 1402] },
  "/dashboard-hero/complete.png": { width: 1254, height: 1191, alpha: [79, 105, 1125, 1191] },
  "/dashboard-hero/notifications.png": { width: 1122, height: 1402, alpha: [0, 63, 1100, 1402] },
  "/dashboard-hero/admin/admin-overview.png": { width: 1254, height: 1229, alpha: [0, 0, 1242, 1229] },
  "/dashboard-hero/admin/admin-users.png": { width: 1254, height: 1254, alpha: [0, 17, 1246, 1254] },
  "/dashboard-hero/admin/admin-analytics.png": { width: 1254, height: 1254, alpha: [37, 12, 1222, 1254] },
  "/dashboard-hero/admin/admin-performance.png": { width: 1254, height: 1254, alpha: [0, 0, 1234, 1254] },
  "/dashboard-hero/admin/admin-security.png": { width: 1254, height: 1217, alpha: [0, 0, 1244, 1217] },
  "/dashboard-hero/admin/admin-announcements.png": { width: 1254, height: 1254, alpha: [0, 0, 1240, 1254] },
  "/dashboard-hero/admin/admin-support.png": { width: 1254, height: 1254, alpha: [0, 0, 1222, 1254] },
  "/dashboard-hero/admin/admin-settings.png": { width: 1254, height: 1254, alpha: [0, 0, 1234, 1254] },
};

export function getLearnerHeroMascotFrame(src: string) {
  const frame = mascotFrames[src] ?? { width: 1, height: 1, alpha: [0, 0, 1, 1] as const };
  const [left, top, right, bottom] = frame.alpha;
  const cropWidth = right - left;
  const cropHeight = bottom - top;
  return {
    width: frame.width,
    height: frame.height,
    aspectRatio: `${cropWidth} / ${cropHeight}`,
    fit: frame.fit ?? "cover",
    imageStyle: {
      width: `${frame.width / cropWidth * 100}%`,
      height: `${frame.height / cropHeight * 100}%`,
      left: `${-left / cropWidth * 100}%`,
      top: `${-top / cropHeight * 100}%`,
    } satisfies CSSProperties,
  };
}

export const dashboardHeroHeightClass = "min-h-[180px] md:min-h-[240px] xl:min-h-[280px]";
