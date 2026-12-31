"use client";

import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { SceneArt } from "../scene/scene-art";
import { ContactForm } from "./contact-form";

export function ContactCard() {
  return (
    <section id="contact" aria-labelledby="contact-title" className="@container/contact scroll-mt-32 overflow-hidden rounded-[28px] border border-border bg-surface xl:rounded-[44px]">
      <div className="grid md:@min-[864px]/contact:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="relative min-h-[620px] min-w-0 overflow-hidden bg-[#E9F6F1]">
          <SceneArt scene="contact" label="Abii holding an envelope beside a mailbox" preserveAspectRatio="xMidYMax meet" className="absolute inset-0 size-full" />
          <ScrollReveal as="header" distance={0} className="relative pl-6 pr-20 pt-8 md:pl-10 md:pr-24 md:pt-10 xl:pl-12 xl:pt-14">
            <h2 id="contact-title" className="text-[32px] font-semibold leading-[1.1] tracking-[-.035em] md:text-[38px]">
              Still need a hand? <span className="text-primary">We&apos;re here to listen.</span>
            </h2>
            <p className="mt-4 max-w-[44ch] text-[15px] leading-[1.7] md:text-[17px]">
              Didn&apos;t find what you were looking for? Send us a message and tell us how we can help.
            </p>
          </ScrollReveal>
        </div>
        <div className="min-w-0 border-t border-border bg-surface p-5 md:p-8 md:@min-[864px]/contact:border-l md:@min-[864px]/contact:border-t-0 xl:p-14">
          <ScrollReveal distance={0} delay={0.24} revealOnFocus>
            <ContactForm />
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
