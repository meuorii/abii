import Link from "next/link";
import { LandingBrand } from "./landing-brand";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { homepageFooterGridClassName } from "./home-layout";

const legalLink = "inline-flex min-h-9 items-center text-[13px] text-muted transition-colors duration-150 hover:text-primary-hover focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-primary";

const footerLink = "inline-flex min-h-11 items-center text-[15px] text-muted transition-colors duration-150 hover:text-primary-hover focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-primary";

export function LandingFooter({ homepage = false }: { homepage?: boolean }) {
  return <footer className={`bg-secondary-surface ${homepage ? "py-10 md:py-12 xl:py-16" : "py-10 md:py-16"}`}>
    <div className={`grid ${homepage ? homepageFooterGridClassName : "mx-auto w-[min(1120px,calc(100%-2.5rem))] sm:w-[min(1120px,calc(100%-3rem))]"} grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))] md:gap-x-8 xl:gap-x-12`}>
      <ScrollReveal className="col-span-2 max-w-[25rem] md:col-span-1"><LandingBrand size="footer" /><p className="mt-4 text-[clamp(1rem,1.5vw,1.125rem)] font-medium leading-relaxed tracking-[-.015em] text-foreground">Learn a little. Remember a lot.</p><p className="mt-2 max-w-[34ch] text-sm leading-relaxed text-muted">A friendly place to organize your learning and make every study session count.</p></ScrollReveal>
      <ScrollReveal delay={0.08}><nav className="grid content-start gap-1" aria-label="Explore"><h2 className="mb-2 text-[15px] font-semibold tracking-[-.01em] text-foreground">Explore</h2><Link className={footerLink} href="/">Home</Link><Link className={footerLink} href="/features">Features</Link><Link className={footerLink} href="/blogs">Blogs</Link></nav></ScrollReveal>
      <ScrollReveal delay={0.16}><nav className="grid content-start gap-1" aria-label="Support"><h2 className="mb-2 text-[15px] font-semibold tracking-[-.01em] text-foreground">Support</h2><p className="mb-1 max-w-[28ch] text-xs leading-relaxed text-muted">Guides, answers, and a friendly way to reach us.</p><Link className={footerLink} href="/support#help-center">Help Center</Link><Link className={footerLink} href="/support#faqs">FAQs</Link><Link className={footerLink} href="/support#contact">Contact Us</Link></nav></ScrollReveal>
      <ScrollReveal preset="button" delay={0.2} rootMargin="0px" className="col-span-2 mt-2 border-t border-border/80 pt-5 md:col-span-3 md:mt-4"><div className="flex flex-col gap-4 text-xs leading-relaxed text-muted sm:flex-row sm:items-center sm:justify-between"><small>© 2026 Abii. All rights reserved.</small><div className="flex flex-wrap gap-x-5 gap-y-2"><Link className={legalLink} href="/privacy">Privacy Policy</Link><Link className={legalLink} href="/terms">Terms and Conditions</Link><Link className={legalLink} href="/delete-account">Delete Account</Link></div></div></ScrollReveal>
    </div>
  </footer>;
}
