import Link from "next/link";
import type { ReactNode } from "react";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingNav } from "@/components/landing/landing-nav";
import { LEGAL_CONTACT, LEGAL_UPDATED } from "@/lib/legal";

export type LegalSection = { title: string; body: ReactNode };

export const legalLinkClassName = "font-semibold text-foreground underline decoration-primary underline-offset-4 wrap-anywhere focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function ContactEmail() {
  return <a className={legalLinkClassName} href={`mailto:${LEGAL_CONTACT}`}>{LEGAL_CONTACT}</a>;
}

export function LegalPage({ title, summary, sections }: { title: string; summary: string[]; sections: LegalSection[] }) {
  return (
    <div className="bg-background text-foreground">
      <LandingNav homepage />
      <main className="mx-auto w-full max-w-[760px] px-5 pb-16 pt-28 md:px-8 md:pb-24 md:pt-36">
        <h1 className="text-[32px] font-bold leading-[1.12] tracking-[-.03em] md:text-5xl">{title}</h1>
        <p className="mt-3 text-sm text-muted">Last updated: {LEGAL_UPDATED}. Meuorii is operated by Kian J. Fontillas.</p>
        <section aria-labelledby="summary-title" className="mt-8 rounded-2xl bg-secondary-surface p-5 md:p-6">
          <h2 id="summary-title" className="text-base font-bold">The short version</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed">{summary.map((item) => <li key={item}>{item}</li>)}</ul>
        </section>
        {sections.map((section) => (
          <section key={section.title} className="mt-10">
            <h2 className="text-xl font-bold tracking-[-.01em] md:text-2xl">{section.title}</h2>
            <div className="mt-3 space-y-3 text-[15px] leading-[1.75] [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">{section.body}</div>
          </section>
        ))}
        <nav aria-label="Legal pages" className="mt-12 flex flex-wrap gap-x-6 gap-y-3 border-t border-border pt-6 text-sm">
          <Link className={legalLinkClassName} href="/privacy">Privacy Policy</Link>
          <Link className={legalLinkClassName} href="/terms">Terms and Conditions</Link>
          <Link className={legalLinkClassName} href="/delete-account">Delete your account</Link>
        </nav>
      </main>
      <LandingFooter homepage />
    </div>
  );
}
