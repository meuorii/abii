"use client";

import Image from "next/image";
import { useState } from "react";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { ContactForm } from "./contact-form";

const mascot = { width: 1174, height: 1204, left: 112, top: 99, right: 1062, bottom: 1204 };
const visibleWidth = mascot.right - mascot.left;
const visibleHeight = mascot.bottom - mascot.top;

export function ContactCard() {
  const [artFailed, setArtFailed] = useState(false);

  return (
    <section id="contact" aria-labelledby="contact-title" className="@container/contact scroll-mt-32 overflow-hidden rounded-2xl border border-border md:rounded-[20px] xl:rounded-3xl">
      <div className="grid md:@min-[864px]/contact:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className={`flex min-w-0 flex-col gap-4 bg-secondary-surface px-6 pt-6 md:gap-6 md:px-8 md:pt-8 xl:gap-8 xl:px-10 xl:pt-10 ${artFailed ? "" : "md:@min-[600px]/contact:@max-[864px]/contact:grid md:@min-[600px]/contact:@max-[864px]/contact:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"}`}>
          <ScrollReveal as="header" distance={0}>
            <h2 id="contact-title" className="text-[32px] font-bold leading-[1.12] tracking-[-.03em] md:text-[40px] md:leading-[1.08] md:tracking-[-.035em] xl:text-[56px] xl:leading-[1.05] xl:tracking-[-.04em]">
              Still need a hand? <span className="text-primary">We&apos;re here to listen.</span>
            </h2>
            <p className="mt-3 max-w-[60ch] text-sm leading-[1.65] text-muted md:mt-4 md:text-base xl:mt-5 xl:text-lg xl:leading-[1.7]">
              Didn&apos;t find what you were looking for? Send us a message and tell us how we can help.
            </p>
          </ScrollReveal>
          {!artFailed && (
            <div className="mt-auto grid min-w-0 justify-items-center self-end w-full">
              <ScrollReveal preset="image" distance={0} delay={0.12} className="relative w-[min(100%,calc(var(--art-height)*var(--art-ratio)))] overflow-hidden [--art-height:144px] md:[--art-height:220px] xl:[--art-height:300px]"
                style={{ "--art-ratio": String(visibleWidth / visibleHeight), aspectRatio: `${visibleWidth} / ${visibleHeight}` } as React.CSSProperties}>
                <Image
                  src="/landing/support/support-contact-mascot.png"
                  alt=""
                  width={mascot.width}
                  height={mascot.height}
                  sizes="(width < 768px) 153px, (width < 1280px) 234px, 319px"
                  className="absolute h-auto max-w-none"
                  style={{
                    width: `${(mascot.width / visibleWidth) * 100}%`,
                    left: `${(-mascot.left / visibleWidth) * 100}%`,
                    bottom: `${(-(mascot.height - mascot.bottom) / visibleHeight) * 100}%`,
                  }}
                  onError={() => setArtFailed(true)}
                />
              </ScrollReveal>
            </div>
          )}
        </div>
        <div className="min-w-0 border-t border-border bg-surface p-5 md:p-8 md:@min-[864px]/contact:border-l md:@min-[864px]/contact:border-t-0 xl:p-10">
          <ScrollReveal distance={0} delay={0.24} revealOnFocus>
            <ContactForm />
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
