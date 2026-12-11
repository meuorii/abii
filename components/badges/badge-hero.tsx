import { AbiiPageHero } from "@/components/ui/abii-page-hero";

export function BadgeHero({ animateEntrance = true }: { animateEntrance?: boolean }) {
  return (
    <AbiiPageHero
      variant="badges"
      headingId="badges-hero-title"
      eyebrow={<p>Your achievements</p>}
      title={<h1 className="abii-hero-heading max-w-[620px]">Every milestone <span className="abii-hero-emphasis">matters!</span></h1>}
      description={<p className="max-w-[480px]">Celebrate the achievements you&apos;ve earned along the way.</p>}
      mascotSrc="/dashboard-hero/badges.png"
      mascotAlt="Abii celebrating your learning achievements"
      priority
      animateEntrance={animateEntrance}
    />
  );
}
