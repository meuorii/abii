import type { ReactNode } from "react";
import { PageEntry } from "@/components/motion/page-entry";
import { homepageContentGridClassName } from "../home-layout";
import { SceneArt } from "./scene-art";

// Below xl the art is cropped around Abii: the SVG is wider than its frame and shifted per scene.
const scenes = {
  home: { wall: "bg-[#FFF2F5]", fade: "from-[#FFF2F5]", art: "left-[-125%] md:left-[-60%]" },
  features: { wall: "bg-[#FFF7EC]", fade: "from-[#FFF7EC]", art: "left-[-107%] md:left-[-54%]" },
  blogs: { wall: "bg-[#EFE6FA]", fade: "from-[#EFE6FA]", art: "left-[-125%] md:left-[-60%]" },
  support: { wall: "bg-[#E9F6F1]", fade: "from-[#E9F6F1]", art: "left-[-118%] md:left-[-60%]" },
} as const;

export const heroTitleClassName = "text-[clamp(36px,10vw,44px)] font-bold leading-[1.05] tracking-[-.045em] text-balance md:text-[60px] xl:text-[clamp(60px,5vw,76px)]";
export const heroTextClassName = "mt-4 max-w-[44ch] text-[15px] leading-[1.7] text-foreground md:text-base xl:mt-6 xl:text-lg";

export function SceneHero({ scene, titleId, label, children }: { scene: keyof typeof scenes; titleId: string; label: string; children: ReactNode }) {
  const { wall, fade, art } = scenes[scene];
  return (
    <section data-scene-stage aria-labelledby={titleId} className={`relative isolate overflow-hidden rounded-[20px] md:rounded-3xl xl:h-[clamp(720px,56vw,880px)] xl:rounded-[28px] ${wall}`}>
      <div className="relative z-10 pt-[calc(96px+env(safe-area-inset-top))] md:pt-[calc(120px+env(safe-area-inset-top))] xl:pointer-events-none xl:absolute xl:inset-y-0 xl:left-0 xl:flex xl:w-full xl:items-center xl:pt-24">
        <div className={homepageContentGridClassName}>
          <div className="pointer-events-auto max-w-[37.5rem] max-md:mx-auto max-md:text-center xl:max-w-[min(37.5rem,42vw)]">{children}</div>
        </div>
      </div>
      {/* The wall-colour fade at the top keeps the bare navbar readable over the room. */}
      <PageEntry className="relative aspect-[10/11] overflow-hidden md:aspect-[16/10] xl:absolute xl:inset-0 xl:aspect-auto" distance={0} duration={0.95}>
        <SceneArt scene={scene} interactive label={label} preserveAspectRatio="xMaxYMax slice" className={`absolute bottom-0 h-auto w-[240%] max-w-none md:w-[160%] xl:inset-0 xl:h-full xl:w-full ${art}`} />
        <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b to-transparent xl:h-40 xl:from-50% ${fade}`} />
      </PageEntry>
    </section>
  );
}
