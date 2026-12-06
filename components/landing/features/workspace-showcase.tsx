"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { featureHeading, screenshotFrame, sectionSpacing, supportingCopy } from "./feature-styles";
import { ScreenshotViewer } from "./screenshot-viewer";

const slides = [
  {
    stepName: "Subject Folders",
    title: "Bring your subjects together.",
    description: "Group related subjects into folders by semester, course, or category. Keep your study library organized from the start.",
    src: "1-subject-folders.png",
    alt: "Abii workspace showing organized subject folders",
  },
  {
    stepName: "Subjects",
    title: "Every subject, all in one place.",
    description: "Access the topics, flashcards, and mastery progress belonging to each subject without losing track of your study materials.",
    src: "2-subjects.png",
    alt: "Abii workspace showing the subjects inside an organized folder",
  },
  {
    stepName: "Topic Folders",
    title: "Make room for every lesson.",
    description: "Group related lessons, units, and exam coverage into topic folders, making larger subjects easier to navigate.",
    src: "3-topic-folders.png",
    alt: "Abii workspace showing topic folders within a subject",
  },
  {
    stepName: "Topics",
    title: "One topic at a time.",
    description: "Break down each subject into focused topics so you can concentrate on the concepts that matter most to your next study session.",
    src: "4-topics.png",
    alt: "Abii workspace showing the topics in a topic folder",
  },
  {
    stepName: "Flashcards",
    title: "Your flashcards, ready to review.",
    description: "Keep questions, answers, and hints organized within their corresponding topics, ready whenever you need to practice.",
    src: "flashcards.png",
    alt: "Abii workspace showing the flashcards within a topic",
  },
];

const arrowClass = "grid size-11 place-items-center rounded-xl border border-border text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function WorkspaceShowcase() {
  const [active, setActive] = useState(0);
  const chapterIndex = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const slide = slides[active];
  const src = `/landing/features/${slide.src}`;
  const select = (next: number) => setActive((next + slides.length) % slides.length);
  const step = String(active + 1).padStart(2, "0");
  const total = String(slides.length).padStart(2, "0");

  useLayoutEffect(() => {
    const index = chapterIndex.current;
    const selected = index?.querySelector('[aria-current="step"]');
    if (!index || !selected) return;
    const viewport = index.getBoundingClientRect();
    const button = selected.getBoundingClientRect();
    if (button.left < viewport.left) index.scrollLeft += button.left - viewport.left;
    else if (button.right > viewport.left + index.clientWidth) {
      index.scrollLeft += button.right - (viewport.left + index.clientWidth);
    }
  }, [active]);

  return (
    <figure className={`min-w-0 ${sectionSpacing}`}>
      <ScrollReveal delay={0.12} revealOnFocus>
        <nav ref={chapterIndex} aria-label="Workspace walkthrough chapters" className="flex min-w-0 overflow-x-auto overscroll-x-contain border-b border-border">
          {slides.map((item, index) => (
            <button
              type="button"
              key={item.src}
              className="flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap border-b-2 border-transparent px-3 text-xs font-semibold text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-primary aria-[current=step]:border-primary aria-[current=step]:text-foreground md:text-[13px] xl:text-sm @min-[46rem]/features:flex-1"
              aria-current={index === active ? "step" : undefined}
              onClick={() => select(index)}
            >
              <span className="tabular-nums">{String(index + 1).padStart(2, "0")}</span>
              <span>{item.stepName}</span>
            </button>
          ))}
        </nav>
      </ScrollReveal>
      <ScrollReveal preset="image" className="mt-3 md:mt-4 xl:mt-5">
        <div className={`relative aspect-video overflow-hidden bg-surface ${screenshotFrame}`}>
          <AnimatePresence initial={false}>
            <m.div
              key={slide.src}
              className="absolute inset-0"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.16 }}
            >
              <Image src={src} alt="" fill className="object-contain" unoptimized />
            </m.div>
          </AnimatePresence>
          <span role="img" aria-label={slide.alt} className="sr-only" />
        </div>
      </ScrollReveal>
      <figcaption className="mt-4 md:mt-5 xl:mt-6">
        <ScrollReveal revealOnFocus className="flex min-w-0 flex-col gap-3 md:gap-4 xl:gap-5 @min-[52rem]/features:flex-row @min-[52rem]/features:items-end @min-[52rem]/features:justify-between">
          <div aria-live="polite" aria-atomic="true" className="min-w-0">
            <p className="text-[13px] font-semibold text-muted md:text-sm xl:text-base">{slide.stepName}<span className="sr-only">, chapter {active + 1} of {slides.length}.</span></p>
            <h3 className={`mt-1.5 ${featureHeading}`}>{slide.title}</h3>
            <p className={`mt-2 max-w-[65ch] ${supportingCopy}`}>{slide.description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 @min-[52rem]/features:shrink-0">
            <ScreenshotViewer src={src} alt={slide.alt} width={1920} height={1080} title={slide.stepName} />
            <div className="flex items-center gap-2">
              <span aria-hidden="true" className="text-xs tabular-nums text-muted">{step} / {total}</span>
              <button type="button" className={arrowClass} onClick={() => select(active - 1)} aria-label="Previous workspace view"><ChevronLeft aria-hidden="true" /></button>
              <button type="button" className={arrowClass} onClick={() => select(active + 1)} aria-label="Next workspace view"><ChevronRight aria-hidden="true" /></button>
            </div>
          </div>
        </ScrollReveal>
      </figcaption>
    </figure>
  );
}
