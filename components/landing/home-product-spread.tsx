"use client";

import Image from "next/image";
import { useRef } from "react";
import { ScrollReveal } from "@/components/motion/scroll-reveal";

export function HomeProductSpread() {
  const spreadRef = useRef<HTMLDivElement>(null);

  return <div className="w-full">
    <ScrollReveal revealOnFocus>
      <h2 id="product-heading" className="text-[28px] font-bold leading-[1.1] tracking-[-.03em] md:text-[36px] lg:text-[48px]">Your space to learn, practice, and <span className="text-primary">grow</span>.</h2>
    </ScrollReveal>
    <ScrollReveal delay={0.12}>
      <div aria-hidden="true" className="mt-4 border-t border-border md:mt-5 lg:mt-6" />
    </ScrollReveal>
    <div ref={spreadRef} className="mt-5 grid items-center gap-5 md:mt-6 md:grid-cols-2 md:gap-6 lg:mt-8 lg:grid-cols-[3fr_2fr] lg:gap-12">
      <ScrollReveal preset="image" delay={0.24} sharedTriggerRef={spreadRef} sharedTriggerBreakpoint={768} className="min-w-0">
        <Image className="aspect-[4/3] h-auto w-full rounded-xl object-cover md:rounded-[14px] lg:rounded-2xl" src="/landing/home/product.png" alt="Abii organizing, reading, recalling, and celebrating in a connected study workspace" width={1448} height={1086} quality={95} sizes="(max-width: 767px) calc(100vw - 60px), (max-width: 1023px) calc((100vw - 120px) / 2), (max-width: 1639px) calc((100vw - 40px - 2 * clamp(48px,5vw,80px) - 48px) * .6), 835px" />
      </ScrollReveal>
      <ScrollReveal delay={0.24} sharedTriggerRef={spreadRef} sharedTriggerBreakpoint={768} revealOnFocus className="min-w-0">
        <div className="grid gap-3 text-sm leading-[1.65] text-muted md:gap-3.5 md:text-base md:leading-[1.7] lg:gap-4 lg:text-lg lg:leading-[1.7]">
          <p>Abii brings your study materials, active recall practice, and learning progress together in one friendly workspace. Organize your subjects into folders, break lessons into manageable topics, and create personalized flashcards that fit the way you learn.</p>
          <p>Go beyond simply reading your notes with interactive review sessions designed to challenge your memory. Practice through different question formats, revisit challenging flashcards, and discover which areas need more attention.</p>
          <p>Whether you&apos;re preparing for an upcoming exam or building a consistent study habit, Abii helps you approach learning one manageable step at a time.</p>
        </div>
        <a className="mt-5 inline-block px-0 text-primary underline-offset-4 transition-colors hover:text-primary-hover hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary focus-visible:underline lg:mt-6" href="#how-abii-works">Explore All Features</a>
      </ScrollReveal>
    </div>
  </div>;
}
