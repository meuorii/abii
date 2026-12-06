"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";
import { ScrollReveal } from "@/components/motion/scroll-reveal";

export function HomeProductSpread() {
  const spreadRef = useRef<HTMLDivElement>(null);
  const [sideBySide, setSideBySide] = useState<boolean | null>(null);

  useLayoutEffect(() => {
    const spread = spreadRef.current;
    if (!spread) return;
    // Use the rendered tracks so the trigger follows the container query.
    const measure = () => setSideBySide(getComputedStyle(spread).gridTemplateColumns.trim().split(/\s+/).length > 1);
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(spread);
    return () => observer.disconnect();
  }, []);

  const spreadReveal = {
    delay: 0.24,
    rootMargin: "0px",
    enabled: sideBySide !== null,
    sharedTriggerRef: spreadRef,
    sharedTriggerActive: sideBySide === true,
  };

  return <div className="w-full">
    <ScrollReveal rootMargin="0px" revealOnFocus>
      <h2 id="product-heading" className="text-[28px] font-bold leading-[1.1] tracking-[-.03em] md:text-[36px] xl:text-[48px]">Your space to learn, practice, and <span className="text-primary">grow</span>.</h2>
    </ScrollReveal>
    <ScrollReveal delay={0.12} rootMargin="0px" className="mt-4 md:mt-5 xl:mt-6">
      <div aria-hidden="true" className="h-px bg-border" />
    </ScrollReveal>
    <div ref={spreadRef} className="mt-5 grid items-center gap-5 md:mt-6 md:@min-[40rem]/home:max-xl:grid-cols-2 md:gap-6 xl:mt-8 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:gap-12">
      <ScrollReveal {...spreadReveal} preset="image" className="min-w-0">
        <Image className="aspect-[4/3] h-auto w-full rounded-xl object-cover md:rounded-[14px] xl:rounded-2xl" src="/landing/home/product.png" alt="Abii organizing, reading, recalling, and celebrating in a connected study workspace" width={1448} height={1086} quality={95} sizes="(width < 768px) calc(100vw - 60px), (width < 1280px) calc((100vw - 120px) / 2), (max-width: 1639px) calc((100vw - 40px - 2 * clamp(48px,5vw,80px) - 48px) * .6), 835px" />
      </ScrollReveal>
      <ScrollReveal {...spreadReveal} revealOnFocus className="min-w-0">
        <div className="grid gap-3 text-sm leading-[1.65] text-muted md:gap-3.5 md:text-base md:leading-[1.7] xl:gap-4 xl:text-lg xl:leading-[1.7]">
          <p>Abii brings your study materials, active recall practice, and learning progress together in one friendly workspace. Organize your subjects into folders, break lessons into manageable topics, and create personalized flashcards that fit the way you learn.</p>
          <p>Go beyond simply reading your notes with interactive review sessions designed to challenge your memory. Practice through different question formats, revisit challenging flashcards, and discover which areas need more attention.</p>
          <p>Whether you&apos;re preparing for an upcoming exam or building a consistent study habit, Abii helps you approach learning one manageable step at a time.</p>
        </div>
        <a className="mt-5 inline-flex min-h-11 items-center px-0 text-primary underline-offset-4 transition-colors hover:text-primary-hover hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary focus-visible:underline xl:mt-6" href="#how-abii-works">Explore All Features</a>
      </ScrollReveal>
    </div>
  </div>;
}
