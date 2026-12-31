import Link from "next/link";
import { PageEntry } from "@/components/motion/page-entry";
import { buttonClassNames } from "@/components/ui/button";
import { SceneHero, heroTextClassName, heroTitleClassName } from "./scene/scene-hero";

const primaryButton = buttonClassNames({ variant: "primary", size: "md", className: "min-h-12 rounded-full px-7 py-3 text-sm font-semibold md:text-base" });
const ghostButton = buttonClassNames({ variant: "ghost", size: "md", className: "min-h-12 rounded-full border border-surface bg-surface/75 px-6 py-3 text-sm font-semibold md:text-base" });

export function LandingHero() {
  return (
    <SceneHero scene="home" titleId="landing-title" label="Abii waving in a loft study with a large arched window">
      <PageEntry delay={0.12}>
        <h1 id="landing-title" className={heroTitleClassName}>
          <span className="block">Learn a little.</span>
          <span className="block text-primary">Remember a lot.</span>
        </h1>
      </PageEntry>
      <PageEntry delay={0.3} distance={17} duration={0.75}>
        <p className={`max-md:mx-auto ${heroTextClassName}`}>Meet Abii, your friendly study buddy. Organize your learning, practice with active recall, and turn little study sessions into lasting knowledge all in one place.</p>
      </PageEntry>
      <PageEntry delay={0.4} distance={12} duration={0.7}>
        <div className="mt-6 flex flex-wrap items-center gap-3 max-md:justify-center xl:mt-8">
          <Link data-cheer href="/register" aria-label="Study with Abii: Create an account" className={primaryButton}>Study with Abii</Link>
          <Link href="/features" aria-label="Discover Abii: Explore features" className={ghostButton}>Discover Abii</Link>
        </div>
      </PageEntry>
    </SceneHero>
  );
}
