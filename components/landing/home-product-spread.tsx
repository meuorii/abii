import Link from "next/link";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/motion/scroll-reveal";
import { SceneArt } from "./scene/scene-art";

const cards = [
  { scene: "organize", title: "Organize", text: "Subject folders, topics and personalized flashcards.", span: "lg:col-span-7", label: "Abii holding a folder" },
  { scene: "read", title: "Read", text: "Go through your lessons in one calm place.", span: "lg:col-span-5", label: "Abii reading a book" },
  { scene: "recall", title: "Recall", text: "Challenge your memory before you look at the answer.", span: "lg:col-span-5", label: "Abii thinking about an answer" },
  { scene: "celebrate", title: "Celebrate", text: "Notice your progress and enjoy the little wins.", span: "lg:col-span-7", label: "Abii celebrating in a party hat" },
] as const;

export function HomeProductSpread() {
  return (
    <div className="w-full">
      <div className="grid gap-4 lg:grid-cols-2 lg:items-end lg:gap-16">
        <ScrollReveal revealOnFocus>
          <h2 id="product-heading" className="text-[32px] font-semibold leading-[1.08] tracking-[-.038em] text-balance md:text-[44px] xl:text-[56px]">Your space to learn, practice, and grow.</h2>
        </ScrollReveal>
        <ScrollReveal delay={0.12} revealOnFocus>
          <p className="text-[15px] leading-[1.7] text-muted md:text-[17px]">Abii brings your study materials, active recall practice, and learning progress together in one friendly workspace.</p>
          <Link href="/features" className="mt-3 inline-flex min-h-11 items-center font-semibold underline decoration-primary decoration-2 underline-offset-8 hover:text-primary-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">See How Abii Works</Link>
        </ScrollReveal>
      </div>
      <StaggerContainer as="ul" stagger={0.12} className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-12 lg:gap-5 xl:mt-14">
        {cards.map(({ scene, title, text, span, label }, index) => (
          <StaggerItem as="li" index={index} key={scene} className={span}>
            <article className="flex h-full flex-col gap-4 rounded-[28px] border border-border bg-surface p-3 pb-6 transition-transform duration-300 hover:-translate-y-1.5 motion-reduce:transform-none xl:rounded-[34px]">
              <SceneArt scene={scene} label={label} preserveAspectRatio="xMidYMax slice" className="aspect-[16/11] h-auto w-full rounded-[18px] xl:aspect-auto xl:h-[360px] xl:rounded-3xl" />
              <div className="px-3">
                <h3 className="text-[22px] font-semibold tracking-[-.02em] xl:text-[25px]">{title}</h3>
                <p className="mt-1.5 text-[15px] leading-[1.65] text-muted">{text}</p>
              </div>
            </article>
          </StaggerItem>
        ))}
      </StaggerContainer>
    </div>
  );
}
