import { PageEntry } from "@/components/motion/page-entry";
import { SceneHero, heroTextClassName, heroTitleClassName } from "../scene/scene-hero";

export function BlogsHero() {
  return (
    <SceneHero scene="blogs" titleId="blogs-title" label="Abii sitting on a cushion and reading in a nook with a round window">
      <PageEntry delay={0.12}>
        <h1 id="blogs-title" className={heroTitleClassName}>
          Little ideas for <span className="text-primary">better learning.</span>
        </h1>
      </PageEntry>
      <PageEntry delay={0.3} distance={17} duration={0.75}>
        <p className={`max-md:mx-auto ${heroTextClassName}`}>Explore study tips, learning techniques, and thoughtful ideas to make every study session a little more meaningful.</p>
      </PageEntry>
    </SceneHero>
  );
}
