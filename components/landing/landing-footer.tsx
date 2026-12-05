import Link from "next/link";
import { LandingBrand } from "./landing-brand";
import { ScrollReveal } from "@/components/motion/scroll-reveal";

function Planned({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex min-h-9 items-center text-[15px] leading-relaxed text-muted" aria-disabled="true">{children}</span>;
}

const footerLink = "inline-flex min-h-10 items-center text-[15px] text-muted transition-colors duration-150 hover:text-primary-hover focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-primary";

export function LandingFooter() {
  return <footer className="border-t border-border bg-secondary-surface px-5 py-14 sm:px-6 sm:py-16">
    <div className="mx-auto max-w-6xl">
      <div className="grid gap-11 md:grid-cols-[minmax(0,1.45fr)_minmax(8rem,.55fr)_minmax(9rem,.65fr)] md:gap-x-12 lg:gap-x-20">
        <ScrollReveal className="max-w-[25rem]"><LandingBrand size="footer" /><p className="mt-4 text-[clamp(1rem,1.5vw,1.125rem)] font-medium leading-relaxed tracking-[-.015em] text-foreground">Learn a little. Remember a lot.</p><p className="mt-2 max-w-[34ch] text-sm leading-relaxed text-muted">A friendly place to organize your learning and make every study session count.</p></ScrollReveal>
        <ScrollReveal delay={0.08}><nav className="grid content-start gap-1" aria-label="Explore"><h2 className="mb-2 text-[15px] font-semibold tracking-[-.01em] text-foreground">Explore</h2><Link className={footerLink} href="/">Home</Link><Link className={footerLink} href="/about">About</Link><Link className={footerLink} href="/features">Features</Link><Link className={footerLink} href="/blogs">Blogs</Link></nav></ScrollReveal>
        <ScrollReveal delay={0.16}><nav className="grid content-start gap-1" aria-label="Support"><h2 className="mb-2 text-[15px] font-semibold tracking-[-.01em] text-foreground">Support</h2><p className="mb-1 max-w-[28ch] text-xs leading-relaxed text-muted">Guides, answers, and a friendly way to reach us.</p><Link className={footerLink} href="/support#help-center">Help Center</Link><Link className={footerLink} href="/support#faqs">FAQs</Link><Link className={footerLink} href="/support#contact">Contact Us</Link></nav></ScrollReveal>
      </div>
      <ScrollReveal preset="button" delay={0.2} rootMargin="0px" className="mt-12 border-t border-border/80 pt-6 sm:mt-14"><div className="flex flex-col gap-4 text-xs leading-relaxed text-muted sm:flex-row sm:items-center sm:justify-between"><small>© 2026 Abii. All rights reserved.</small><div className="flex flex-wrap gap-x-5 gap-y-2"><Planned>Privacy Policy</Planned><Planned>Terms of Service</Planned></div></div></ScrollReveal>
    </div>
  </footer>;
}
