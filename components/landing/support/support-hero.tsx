import { PageEntry } from "@/components/motion/page-entry";
import { SceneHero, heroTextClassName, heroTitleClassName } from "../scene/scene-hero";

export function SupportHero() {
  return (
    <SceneHero scene="support" titleId="support-title" label="Abii with a headset at a small help counter">
      <PageEntry delay={0.12}>
        <h1 id="support-title" className={heroTitleClassName}>
          A little help, <span className="text-primary">whenever you need it.</span>
        </h1>
      </PageEntry>
      <PageEntry delay={0.3} distance={17} duration={0.75}>
        <p className={`max-md:mx-auto ${heroTextClassName}`}>Find helpful guides, answers to common questions, and a friendly way to reach us whenever you need a hand.</p>
      </PageEntry>
    </SceneHero>
  );
}
