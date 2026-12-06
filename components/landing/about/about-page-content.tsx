import Image from "next/image";
import Link from "next/link";
import { LandingNav } from "../landing-nav";
import { LandingFooter } from "../landing-footer";
import { ResponsiveHero } from "../responsive-hero";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/motion/scroll-reveal";
import { PageEntry } from "@/components/motion/page-entry";
const container = "mx-auto w-[min(1152px,calc(100%-2.5rem))] sm:w-[min(1152px,calc(100%-3rem))]";
const button = "inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-7 py-2.5 text-sm font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-out hover:-translate-y-px hover:bg-primary-hover active:bg-primary-active active:scale-[.97] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-primary";

const beliefs = [
  { title: "Practice", statement: "Remember by doing.", description: "A little practice helps you understand what you know and what deserves another look." },
  { title: "Progress", statement: "Notice the little wins.", description: "See what you've learned, discover where you can improve, and appreciate your progress." },
  { title: "Consistency", statement: "Grow at your own pace.", description: "Find a rhythm that works for you and come back when you're ready." },
];

export function AboutPageContent() {
  return <div className="bg-secondary-surface text-foreground">
    <a className="absolute left-4 top-3 z-50 -translate-y-[180%] bg-surface px-5 py-3 focus:translate-y-0 focus:outline-3 focus:outline-primary" href="#about-main">Skip to content</a>
    <LandingNav />
    <main id="about-main" tabIndex={-1} className="bg-background rounded-b-[20px] md:rounded-b-[32px]">
      <ResponsiveHero image="/landing/about/about-hero.png" titleId="about-title" mobileImageClassName="object-[68%_center]" desktopImageClassName="md:object-[55%_center] xl:object-center"><div className="max-w-[34rem] md:max-w-[48%]"><PageEntry delay={0.12}><h1 id="about-title" className="max-w-[14ch] text-[clamp(2.125rem,8vw,3rem)] font-bold leading-[1.05] tracking-[-.04em] md:text-[clamp(3rem,4.5vw,4.25rem)]">Meet Abii, your<br />little <span className="text-primary">study buddy.</span></h1></PageEntry><PageEntry delay={0.3} distance={17} duration={0.75}><p className="mt-4 max-w-[48ch] text-[clamp(.9375rem,1.2vw,1.0625rem)] leading-[1.62] text-muted sm:mt-5">Abii is here to make studying feel a little lighter and learning a lot more rewarding. With a friendly companion by your side, every small step becomes part of something bigger.</p></PageEntry></div></ResponsiveHero>
      <section className="bg-secondary-surface" aria-labelledby="why-title"><div className={`${container} grid gap-7 py-16 md:grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)] md:gap-8 xl:grid-cols-2 xl:gap-10 sm:py-20`}>
        <ScrollReveal><h2 id="why-title" className="max-w-[16ch] text-[clamp(1.875rem,6vw,2.5rem)] font-bold leading-[1.1] tracking-[-.035em] md:text-[clamp(2.5rem,3.5vw,3.375rem)]">Studying shouldn&apos;t<br />feel <span className="text-primary">so overwhelming.</span></h2></ScrollReveal>
        <div className="grid gap-5 text-[15px] leading-[1.7] text-muted xl:grid-cols-2"><ScrollReveal delay={0.08}><p>Between scattered notes, endless rereading, and figuring out what to study next, learning can sometimes feel harder than it needs to be.</p></ScrollReveal><ScrollReveal delay={0.16}><p>That&apos;s why Abii exists to bring a little clarity to your study routine, help you practice what you&apos;ve learned, and make every small step feel like progress.</p></ScrollReveal></div>
      </div></section>
      <section className={`${container} py-16 text-center sm:py-[5.5rem]`} aria-labelledby="beliefs-title"><ScrollReveal><h2 id="beliefs-title" className="mx-auto max-w-[19ch] text-[clamp(1.875rem,6vw,2.5rem)] font-bold leading-[1.1] tracking-[-.035em] md:text-[clamp(2.5rem,3.5vw,3.125rem)]">Small steps make a big difference.</h2></ScrollReveal><StaggerContainer stagger={0.09} className="mt-8 grid gap-4 text-left md:grid-cols-3 sm:mt-12">{beliefs.map((belief, index) => <StaggerItem className="h-full" index={index} key={belief.title}><article className={`flex h-full min-h-56 flex-col justify-between gap-4 rounded-[1.5rem] p-6 sm:p-7 ${index === 1 ? "bg-surface-hover" : "bg-secondary-surface"}`}><h3 className="text-2xl font-bold tracking-[-.035em] text-primary">{belief.title}</h3><div><h4 className="text-xl font-bold leading-tight tracking-[-.025em]">{belief.statement}</h4><p className="mt-2 max-w-[32ch] text-[15px] leading-[1.7] text-muted">{belief.description}</p></div></article></StaggerItem>)}</StaggerContainer></section>
      <section className={`${container} pb-16 pt-14 sm:pb-20 sm:pt-24`} aria-labelledby="cta-title"><div className="relative isolate overflow-visible"><div aria-hidden="true" className="absolute inset-0 rounded-[2rem] bg-secondary-surface" /><div className="relative z-10 grid md:min-h-[264px] md:grid-cols-[minmax(0,1fr)_minmax(0,36%)] xl:grid-cols-[minmax(0,1fr)_310px] md:items-center"><div className="relative z-20 px-6 pt-8 text-center md:px-10 md:py-9 md:text-left"><ScrollReveal><h2 id="cta-title" className="text-[clamp(1.875rem,6vw,2rem)] font-bold leading-[1.12] tracking-[-.035em]">We&apos;ve met. Now let&apos;s <span className="text-primary">grow together.</span></h2></ScrollReveal><ScrollReveal delay={0.12}><p className="mx-auto mt-3 max-w-[42ch] text-sm leading-relaxed text-muted md:mx-0">Getting to know Abii is just the start. Let&apos;s make learning friendlier, together.</p></ScrollReveal><ScrollReveal preset="button" delay={0.22}><Link href="/register" className={`${button} relative z-30 mt-5`}>Get Started</Link></ScrollReveal></div><ScrollReveal preset="image" delay={0.16} className="pointer-events-none relative z-10 mx-auto mt-8 h-[242px] w-[220px] overflow-hidden md:mt-0 md:h-auto md:w-full md:max-w-[310px] md:self-end xl:absolute xl:bottom-0 xl:right-[4%] xl:z-20 xl:h-[340px] xl:w-[310px]"><Image className="h-auto w-full" src="/landing/about/about-cta-mascot.png" alt="Abii happily waving hello" width={1199} height={1312} quality={95} sizes="(width < 768px) 220px, (width < 1280px) min(36vw, 310px), 310px" /></ScrollReveal></div></div></section>
    </main>
    <LandingFooter />
  </div>;
}
