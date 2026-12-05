import Link from "next/link";
import { ResponsiveHero } from "./responsive-hero";
import { PageEntry } from "@/components/motion/page-entry";
export function LandingHero() {
  return <ResponsiveHero image="/landing/home/hero.png" titleId="landing-title" mobileImageClassName="object-[69%_center]" desktopImageClassName="md:object-[57%_center] xl:object-center"><div className="w-full max-w-[35rem] md:max-w-[48%]">
      <PageEntry delay={0.12}><h1 id="landing-title" className="text-[clamp(2.125rem,8vw,3rem)] font-bold leading-[1.05] tracking-[-.04em] md:text-[clamp(3rem,4.5vw,4.5rem)]">Learn a little.<br/><span className="text-primary">Remember a lot.</span></h1></PageEntry>
      <PageEntry delay={0.3} distance={17} duration={0.75}><p className="mt-4 max-w-[48ch] text-[clamp(.9375rem,1.2vw,1.125rem)] leading-[1.62] text-[var(--muted)] sm:mt-5">Meet Abii, your friendly study buddy. Organize your learning, practice with active recall, and turn little study sessions into lasting knowledge all in one place.</p></PageEntry>
      <PageEntry delay={0.4} distance={12} duration={0.7}><div className="mt-6 flex flex-wrap gap-3 sm:mt-7"><Link href="/register" className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-[26px] py-2.5 text-sm font-semibold text-primary-foreground transition hover:-translate-y-px hover:bg-primary-hover active:bg-primary-active focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-primary motion-reduce:transform-none">Get Started</Link><a href="/features" className="inline-flex min-h-11 items-center justify-center rounded-full bg-transparent px-[18px] py-2.5 text-sm font-semibold text-primary shadow-none transition hover:bg-surface-hover hover:text-primary-hover active:bg-secondary-surface active:text-primary-active focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover focus-visible:ring-offset-2">Explore Features</a></div></PageEntry>
    </div></ResponsiveHero>;
}
