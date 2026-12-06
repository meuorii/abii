import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { PageEntry } from "@/components/motion/page-entry";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/motion/scroll-reveal";
import { buttonClassNames } from "@/components/ui/button";
import { homepageContentGridClassName } from "../home-layout";
import { LandingFooter } from "../landing-footer";
import { LandingNav } from "../landing-nav";

const desktopArtwork = getImageProps({ src: "/landing/about/about-hero.png", alt: "", width: 1672, height: 941, quality: 95, sizes: "calc(100vw - 40px)" }).props;
const tabletArtwork = getImageProps({ src: "/landing/about/about-hero-tablet.png", alt: "", width: 1252, height: 939, quality: 95, sizes: "calc(100vw - 32px)" }).props;
const mobileArtwork = getImageProps({ src: "/landing/about/about-hero-mobile.png", alt: "", width: 626, height: 939, quality: 95, sizes: "calc(100vw - 20px)" }).props;

const eyebrowClassName = "text-[13px] text-muted md:text-sm xl:text-base";
const primaryButton = buttonClassNames({
  variant: "primary",
  size: "md",
  className: "mt-5 min-h-11 rounded-full px-6 py-2.5 text-center md:mt-6",
});

const beliefs = [
  {
    label: "Practice",
    statement: "Remember by doing.",
    description: "Build understanding by recalling what you've learned and revisiting the ideas that need more attention. Every attempt helps you discover what you know and what you're still learning.",
  },
  {
    label: "Progress",
    statement: "Notice the little wins.",
    description: "Recognize what you know, discover where you can improve, and appreciate how far you've come. Progress is about understanding more, not just getting everything right.",
  },
  {
    label: "Consistency",
    statement: "Grow at your own pace.",
    description: "Create a study rhythm that fits your life. Small, meaningful moments of practice can help build lasting learning habits without making every study session feel overwhelming.",
  },
];

function AboutHero() {
  return (
    <section aria-labelledby="about-title" className="relative isolate grid overflow-hidden rounded-[20px] bg-secondary-surface max-md:min-h-[clamp(520px,75svh,680px)] md:aspect-[4/3] md:rounded-3xl xl:aspect-video xl:rounded-[28px]">
      <PageEntry aria-hidden="true" className="pointer-events-none absolute inset-0" distance={0} duration={0.95}>
        <picture>
          <source media="(width < 768px)" srcSet={mobileArtwork.srcSet} sizes={mobileArtwork.sizes} />
          <source media="(768px <= width < 1280px)" srcSet={tabletArtwork.srcSet} sizes={tabletArtwork.sizes} />
          <img {...desktopArtwork} alt="" fetchPriority="high" loading="eager" className="absolute inset-0 size-full object-cover object-center max-md:object-[55%_top]" />
        </picture>
      </PageEntry>
      <div className="relative pb-12 pt-[calc(88px+env(safe-area-inset-top))] md:pb-10 md:pt-[calc(104px+env(safe-area-inset-top))] xl:flex xl:items-center xl:pb-12">
        <div className={homepageContentGridClassName}>
          <div className="@container/about-hero w-full max-w-[16rem] md:max-w-[43%] xl:max-w-[50%]">
            <PageEntry delay={0.12}>
              <h1 id="about-title" className="max-w-[15ch] text-[clamp(28px,13cqi,32px)] font-bold leading-[1.1] tracking-[-.03em] [overflow-wrap:anywhere] md:text-[clamp(40px,12.5cqi,56px)] md:leading-[1.08] md:tracking-[-.035em] xl:text-[clamp(64px,12.5cqi,80px)] xl:leading-[1.05] xl:tracking-[-.04em]">
                <span className="xl:block">Meet Abii, your</span>{" "}
                little <span className="text-primary">study buddy.</span>
              </h1>
            </PageEntry>
            <PageEntry delay={0.3} distance={17} duration={0.75}>
              <p className="mt-3 max-w-[24ch] text-[clamp(13px,5.5cqi,14px)] leading-[1.5] text-muted md:hidden">
                A friendly study companion to make learning feel lighter and every little step more rewarding.
              </p>
              <p className="mt-4 hidden max-w-[48ch] text-[15px] leading-[1.55] text-muted md:block md:max-xl:max-w-[86%] xl:mt-6 xl:text-base xl:leading-[1.65]">
                Abii is here to make studying feel a little lighter and learning a lot more rewarding. With a friendly companion by your side, every small step becomes part of something bigger.
              </p>
            </PageEntry>
          </div>
        </div>
      </div>
    </section>
  );
}

function AboutPurpose() {
  return (
    <section aria-labelledby="why-title">
      <ScrollReveal as="header">
        <p className={eyebrowClassName}>Why Abii exists</p>
        <h2 id="why-title" className="mt-4 text-[32px] font-bold leading-[1.12] tracking-[-.03em] [overflow-wrap:anywhere] md:mt-5 md:text-[48px] md:leading-[1.08] md:tracking-[-.035em] xl:mt-6 xl:text-[72px] xl:leading-[1.05] xl:tracking-[-.04em]">
          Studying shouldn&apos;t feel <span className="block text-primary">so overwhelming.</span>
        </h2>
      </ScrollReveal>
      <ScrollReveal className="mt-5 md:mt-6 xl:mt-8">
        <div aria-hidden="true" className="border-t border-border" />
      </ScrollReveal>
      <StaggerContainer stagger={0.12} className="mt-4 grid gap-y-3.5 text-sm leading-[1.65] text-muted md:mt-5 md:gap-y-4 md:text-base md:@min-[44rem]/about:grid-cols-2 md:max-xl:gap-x-6 xl:mt-6 xl:gap-x-12 xl:gap-y-5 xl:text-lg xl:leading-[1.7]">
        <StaggerItem index={1}>
          <p className="max-w-[65ch]">Between scattered notes, endless rereading, and figuring out what to study next, learning can sometimes feel harder than it needs to be. Even when you spend hours studying, it can be difficult to tell what you truly remember and what still needs more attention.</p>
        </StaggerItem>
        <StaggerItem index={2}>
          <p className="max-w-[65ch]">That&apos;s why Abii exists to bring a little clarity to your study routine. By helping you organize what you learn, practice active recall, and recognize your progress, Abii makes studying feel more manageable, one meaningful step at a time.</p>
        </StaggerItem>
      </StaggerContainer>
    </section>
  );
}

function AboutBeliefs() {
  return (
    <section aria-labelledby="beliefs-title" className="grid items-start gap-y-5 md:gap-y-6 md:@min-[48rem]/about:max-xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] xl:grid-cols-12">
      <ScrollReveal as="header" className="min-w-0 md:@min-[48rem]/about:max-xl:pr-3 xl:col-span-5 xl:pr-6">
        <p className={eyebrowClassName}>What we believe</p>
        <h2 id="beliefs-title" className="mt-4 max-w-[14ch] text-[32px] font-bold leading-[1.12] tracking-[-.03em] [overflow-wrap:anywhere] md:mt-5 md:text-[44px] md:leading-[1.08] md:tracking-[-.035em] xl:mt-6 xl:text-[64px] xl:leading-[1.05] xl:tracking-[-.04em]">
          Small steps make a big <span className="text-primary">difference.</span>
        </h2>
      </ScrollReveal>
      <div className="relative min-w-0 before:absolute before:inset-x-0 before:-top-2.5 before:border-t before:border-border md:before:-top-3 md:@min-[48rem]/about:border-l md:@min-[48rem]/about:border-border md:@min-[48rem]/about:before:hidden md:@min-[48rem]/about:max-xl:pl-3 xl:col-span-7 xl:pl-6">
        <StaggerContainer as="ul" stagger={0.12} className="grid gap-5 md:gap-6 xl:gap-8">
          {beliefs.map((belief, index) => (
            <li key={belief.label} className="relative min-w-0 not-first:before:absolute not-first:before:inset-x-0 not-first:before:-top-2.5 not-first:before:border-t not-first:before:border-border md:not-first:before:-top-3 xl:not-first:before:-top-4">
              <StaggerItem index={index}>
                <p className="text-[13px] font-semibold text-primary md:text-sm xl:text-[15px]">{belief.label}</p>
                <h3 className="mt-1.5 text-[22px] font-bold leading-tight tracking-[-.025em] md:mt-2 md:text-2xl xl:text-[28px]">{belief.statement}</h3>
                <p className="mt-2 max-w-[65ch] text-sm leading-[1.65] text-muted md:mt-2.5 md:text-base xl:mt-3 xl:text-[17px] xl:leading-[1.7]">{belief.description}</p>
              </StaggerItem>
            </li>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}

function AboutInvitation() {
  return (
    <section aria-labelledby="cta-title" className="grid grid-cols-1 rounded-2xl bg-secondary-surface md:min-h-[280px] md:rounded-[20px] md:@min-[44rem]/about:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:min-h-[320px] xl:rounded-3xl">
      <div className="flex min-w-0 flex-col justify-center p-5 md:p-8 xl:p-12">
        <ScrollReveal>
          <h2 id="cta-title" className="text-[32px] font-bold leading-[1.15] tracking-[-.03em] [overflow-wrap:anywhere] md:text-[40px] md:leading-[1.1] xl:text-[56px]">
            We&apos;ve met. Now let&apos;s <span className="text-primary">grow together.</span>
          </h2>
        </ScrollReveal>
        <ScrollReveal delay={0.12}>
          <p className="mt-3 text-base leading-[1.65] text-muted md:mt-3.5 md:text-[17px] xl:mt-4 xl:text-xl">Let&apos;s make every little study session count.</p>
        </ScrollReveal>
        <ScrollReveal preset="button" delay={0.24} revealOnFocus>
          <Link href="/register" aria-label="Let's Learn Together: Create an account" className={primaryButton}>Let&apos;s Learn Together</Link>
        </ScrollReveal>
      </div>
      <ScrollReveal preset="image" delay={0.24} className="flex min-w-0 items-end justify-center md:@min-[44rem]/about:justify-end">
        <Image
          src="/landing/about/about-cta-mascot.png"
          alt="Abii happily waving hello"
          width={1199}
          height={1312}
          quality={95}
          sizes="(width < 768px) min(280px, calc(100vw - 60px)), (width < 800px) 280px, (width < 1280px) min(280px, calc((100vw - 96px) * .4)), 320px"
          className="h-auto w-full max-w-[280px] object-contain object-bottom xl:max-w-[320px]"
        />
      </ScrollReveal>
    </section>
  );
}

export function AboutPageContent() {
  return (
    <div className="bg-secondary-surface text-foreground">
      <a className="absolute left-4 top-3 z-[70] -translate-y-[180%] bg-surface px-5 py-3 focus:translate-y-0 focus:outline-3 focus:outline-primary" href="#about-main">Skip to content</a>
      <LandingNav homepage />
      <main id="about-main" tabIndex={-1} className="w-full bg-secondary-surface p-2.5 md:p-4 xl:p-5">
        <AboutHero />
        <div className="relative z-10 -mt-11 w-full rounded-[24px] bg-background md:-mt-8 md:rounded-[28px] xl:-mt-12 xl:rounded-[32px]">
          <div className={`${homepageContentGridClassName} @container/about grid gap-y-14 py-8 [overflow-wrap:anywhere] md:gap-y-20 md:py-12 xl:gap-y-28 xl:py-16`}>
            <AboutPurpose />
            <AboutBeliefs />
            <AboutInvitation />
          </div>
        </div>
      </main>
      <LandingFooter homepage />
    </div>
  );
}
