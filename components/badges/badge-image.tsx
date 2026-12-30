import type { BadgeId } from "@/lib/badges/types";
import { VectorBadge } from "./vector-badge";

type BadgeImageProps = {
  badgeId: BadgeId;
  unlocked: boolean;
  /** An empty string marks the artwork as decorative. */
  alt: string;
  /** CSS sizing such as `h-20 w-20` or `w-full`; artwork remains uncropped. */
  className?: string;
  /** Details and featured badges loop; grids play once. */
  play?: "loop" | "once";
};

export function BadgeImage({ badgeId, unlocked, alt, className, play }: BadgeImageProps) {
  return <VectorBadge badgeId={badgeId} locked={!unlocked} label={alt} play={play} className={`aspect-square h-full w-full max-w-full ${className ?? ""}`} />;
}
