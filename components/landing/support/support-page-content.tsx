"use client";

import Link from "next/link";
import { ArrowUpRight, Check, Info, Minus, Plus } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { LandingNav } from "../landing-nav";
import { LandingFooter } from "../landing-footer";
import { homepageContentGridClassName } from "../home-layout";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/motion/scroll-reveal";
import { ContactCard } from "./contact-card";
import { SupportHero } from "./support-hero";
import { findGuide, helpCategories, supportFaqs } from "./support-content";
import { resolveHelpSelection } from "./support-navigation";

const masthead = "text-[32px] font-bold leading-[1.12] tracking-[-.03em] md:leading-[1.08] md:tracking-[-.035em] xl:text-[64px] xl:leading-[1.05] xl:tracking-[-.04em]";
const intro = "mt-3 max-w-[68ch] text-sm leading-[1.65] text-muted md:mt-4 md:text-base xl:mt-5 xl:text-lg xl:leading-[1.7]";
const textAction = "inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline decoration-primary/70 underline-offset-4 transition-colors hover:text-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary xl:text-[15px]";
const selectedRow = "aria-pressed:bg-secondary-surface aria-pressed:font-semibold aria-pressed:text-foreground";

export function SupportPageContent({ notice }: { notice?: string | null }) {
  const [selection, setSelection] = useState({ categoryId: helpCategories[0].id, guideId: helpCategories[0].guides[0].id, jump: false });
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const guideHeading = useRef<HTMLHeadingElement>(null);
  const { category, guide } = resolveHelpSelection(selection.categoryId, selection.guideId);

  useLayoutEffect(() => {
    if (!selection.jump) return;
    const heading = guideHeading.current;
    if (!heading) return;
    heading.focus({ preventScroll: true });
    document.getElementById("help-guide")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      block: "start",
    });
  }, [selection]);

  function selectCategory(id: string) {
    if (category.id === id) return;
    const next = resolveHelpSelection(id);
    setSelection({ categoryId: next.category.id, guideId: next.guide.id, jump: false });
  }

  return (
    <div className="bg-secondary-surface text-foreground">
      <a className="absolute left-4 top-3 z-[70] -translate-y-[180%] bg-surface px-5 py-3 focus:translate-y-0 focus:outline-3 focus:outline-primary" href="#support-main">Skip to content</a>
      <LandingNav homepage />
      <main id="support-main" tabIndex={-1} className="w-full bg-secondary-surface p-2.5 md:p-4 xl:p-5">
        <SupportHero />
        <div className="relative z-10 -mt-12 w-full rounded-[28px] bg-background shadow-[0_-12px_32px_rgb(48_38_43_/_7%)] md:-mt-16 md:rounded-[36px] xl:-mt-24 xl:rounded-[48px]">
          <div className={`${homepageContentGridClassName} grid gap-y-14 py-8 [overflow-wrap:anywhere] md:gap-y-20 md:py-12 xl:gap-y-28 xl:py-16`}>
            <div className="min-w-0">
              {notice?.trim() && (
                <ScrollReveal className="mb-5 md:mb-6 xl:mb-8">
                  <div role="status" className="flex items-start gap-3 rounded-[10px] border border-border bg-info-bg p-3.5 text-sm leading-[1.65] text-info-text md:rounded-xl md:p-4 xl:p-5 xl:text-[15px]">
                    <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                    <p className="min-w-0 whitespace-pre-line">{notice}</p>
                  </div>
                </ScrollReveal>
              )}
              <section id="help-center" className="@container/help min-w-0 scroll-mt-32" aria-labelledby="help-center-title">
                <ScrollReveal as="header">
                  <h2 id="help-center-title" className={`${masthead} md:text-[48px]`}>Everything you need to <span className="text-primary">find your rhythm.</span></h2>
                  <p className={intro}>From organizing your subjects to reviewing what you&apos;ve learned, explore simple guides to help you make the most of Abii.</p>
                </ScrollReveal>
                <div className="mt-6 grid min-w-0 items-start gap-6 border-t border-border pt-5 md:mt-8 md:gap-8 md:pt-6 md:@min-[52rem]/help:grid-cols-[minmax(0,3fr)_minmax(0,7fr)] xl:mt-10 xl:gap-12 xl:pt-8">
                  <aside aria-label="Help topics and guides" className="min-w-0">
                    <ScrollReveal delay={0.12} revealOnFocus>
                      <div className="md:@min-[52rem]/help:hidden">
                        <label className="sr-only" htmlFor="support-category-select">Choose a help topic</label>
                        <select id="support-category-select" value={category.id} onChange={(event) => selectCategory(event.target.value)} className="min-h-12 w-full min-w-0 rounded-xl border border-border bg-surface px-3.5 py-3 text-base font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:px-4">
                          {helpCategories.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                        </select>
                      </div>
                      <nav className="hidden border-b border-border pb-5 md:@min-[52rem]/help:block xl:pb-6" aria-label="Help topics">
                        <ul className="grid gap-1">
                          {helpCategories.map((item) => {
                            const Icon = item.icon;
                            const selected = item.id === category.id;
                            return (
                              <li key={item.id}>
                                <button type="button" aria-pressed={selected} onClick={() => selectCategory(item.id)} className={`flex min-h-12 w-full min-w-0 items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-muted transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:rounded-[10px] xl:text-[15px] ${selectedRow}`}>
                                  <Icon className={`size-[18px] shrink-0 xl:size-5 ${selected ? "text-primary" : ""}`} aria-hidden="true" />
                                  <span>{item.title}</span>
                                  {selected && <Check aria-hidden="true" className="ml-auto size-4 shrink-0 text-primary" />}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </nav>
                      <nav aria-label={`${category.title} guides`} className="mt-4 md:mt-5 xl:mt-6">
                        <p className="mb-2 px-3 text-xs font-semibold text-muted">{category.title} guides</p>
                        <ul className="grid gap-1 sm:grid-cols-2 md:@min-[52rem]/help:grid-cols-1">
                          {category.guides.map((item) => (
                            <li key={item.id}>
                              <button type="button" aria-pressed={item.id === guide.id} onClick={() => {
                                if (item.id !== guide.id) setSelection({ categoryId: category.id, guideId: item.id, jump: false });
                              }} className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm leading-snug text-muted transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary ${selectedRow}`}>
                                <span>{item.title}</span>
                                {item.id === guide.id && <Check aria-hidden="true" className="ml-auto size-4 shrink-0 text-primary" />}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </nav>
                    </ScrollReveal>
                  </aside>
                  <article id="help-guide" aria-labelledby="help-guide-title" className="relative min-w-0 scroll-mt-32 before:pointer-events-none before:absolute before:inset-x-0 before:-top-3 before:border-t before:border-border md:before:-top-4 md:@min-[52rem]/help:before:inset-y-0 md:@min-[52rem]/help:before:left-[-1rem] md:@min-[52rem]/help:before:right-auto md:@min-[52rem]/help:before:border-l md:@min-[52rem]/help:before:border-t-0 xl:before:left-[-1.5rem]">
                    <ScrollReveal delay={0.24} revealOnFocus>
                      <p role="status" className="sr-only">{selection.jump ? "" : `Selected guide: ${guide.title}`}</p>
                      <p className="text-xs font-semibold text-primary md:text-[13px] xl:text-sm">{category.title}</p>
                      <h3 ref={guideHeading} id="help-guide-title" tabIndex={-1} className="mt-2 text-2xl font-bold leading-[1.2] tracking-[-.03em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:mt-2.5 md:text-[30px] xl:mt-3 xl:text-[36px]">{guide.title}</h3>
                      <p className="mt-3 max-w-[68ch] text-[15px] leading-[1.65] text-muted md:mt-4 md:text-base xl:mt-5 xl:text-lg xl:leading-[1.7]">{guide.summary}</p>
                      <div className="mt-5 border-t border-border pt-4 md:mt-6 md:pt-5 xl:mt-7 xl:pt-6">
                        <ol className="grid max-w-[68ch] list-decimal gap-4 pl-5 marker:font-semibold marker:text-primary md:gap-[18px] xl:gap-5">
                          {guide.steps.map((step, index) => <li key={`${guide.id}-${index}`} className="pl-3 text-[15px] leading-[1.75] md:pl-3.5 md:text-base xl:pl-4 xl:text-[17px]">{step}</li>)}
                        </ol>
                      </div>
                      {guide.note && <p className="mt-4 max-w-[68ch] text-sm leading-[1.7] text-muted md:mt-5 xl:mt-6">{guide.note}</p>}
                      {guide.href && <Link href={guide.href} aria-label={`Open in Abii: ${guide.title}`} className={`mt-5 md:mt-6 xl:mt-7 ${textAction}`}>Open in Abii <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" /></Link>}
                    </ScrollReveal>
                  </article>
                </div>
              </section>
            </div>
            <section id="faqs" aria-labelledby="faqs-title" className="min-w-0 scroll-mt-32">
              <ScrollReveal as="header">
                <h2 id="faqs-title" className={`${masthead} md:text-[44px]`}>Good questions deserve <span className="text-primary">simple answers.</span></h2>
                <p className={intro}>Here are a few things students often want to know about learning with Abii.</p>
              </ScrollReveal>
              <StaggerContainer stagger={0.12} className="mt-6 divide-y divide-border border-y border-border md:mt-8 xl:mt-10">
                {supportFaqs.map((faq, index) => {
                  const expanded = openFaq === faq.id;
                  const related = faq.guideId ? findGuide(faq.guideId) : null;
                  return (
                    <StaggerItem key={faq.id} index={index} revealOnFocus>
                      <h3>
                        <button type="button" id={`faq-trigger-${faq.id}`} aria-expanded={expanded} aria-controls={`faq-answer-${faq.id}`} onClick={() => setOpenFaq((current) => current === faq.id ? null : faq.id)} className="flex min-h-[60px] w-full items-center justify-between gap-4 py-4 text-left text-base font-semibold leading-snug focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary md:min-h-16 md:gap-5 md:py-[18px] md:text-[17px] xl:min-h-[72px] xl:gap-6 xl:py-5 xl:text-lg">
                          <span>{faq.question}</span>
                          {expanded ? <Minus aria-hidden="true" className="size-[18px] shrink-0 text-primary md:size-5" /> : <Plus aria-hidden="true" className="size-[18px] shrink-0 text-primary md:size-5" />}
                        </button>
                      </h3>
                      <div id={`faq-answer-${faq.id}`} aria-hidden={!expanded} inert={!expanded} className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                        <div className="min-h-0 overflow-hidden">
                          <div className="max-w-[70ch] pb-5 text-[15px] leading-[1.75] text-muted md:pb-6 xl:pb-7 xl:text-base">
                            <p>{faq.answer}</p>
                            {related && (
                              <button type="button" onClick={() => setSelection({ categoryId: related.category.id, guideId: related.guide.id, jump: true })} className={`mt-3 text-left md:mt-3.5 xl:mt-4 ${textAction}`}>
                                Read: {related.guide.title}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </StaggerItem>
                  );
                })}
              </StaggerContainer>
            </section>
            <ContactCard />
            <p className="mt-6 text-sm leading-relaxed text-muted">Read our <Link className={textAction} href="/privacy">Privacy Policy</Link>, <Link className={textAction} href="/terms">Terms</Link>, or how to <Link className={textAction} href="/delete-account">delete your account</Link>.</p>
          </div>
        </div>
      </main>
      <LandingFooter homepage />
    </div>
  );
}
