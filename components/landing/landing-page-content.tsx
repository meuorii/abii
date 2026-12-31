import Link from "next/link";
import { LandingNav } from "./landing-nav";
import { LandingHero } from "./landing-hero";
import { LandingFooter } from "./landing-footer";
import { HomeProductSpread } from "./home-product-spread";
import { SceneArt } from "./scene/scene-art";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/motion/scroll-reveal";
import { buttonClassNames } from "@/components/ui/button";
import { homepageContentGridClassName } from "./home-layout";

const steps = [
  { scene: "s1", title: "Make it yours.", text: "Group your lessons into folders and topics, then write flashcards in your own words.", label: "Abii making study folders" },
  { scene: "s2", title: "Put your memory to work.", text: "Multiple choice, identification, true or false, and enumeration, with feedback.", label: "Abii holding up a flashcard" },
  { scene: "s3", title: "See what sticks.", text: "Follow your mastery, accuracy and study activity as you go.", label: "Abii pointing at a progress chart" },
] as const;

const beliefs = [
  { tag: "Practice", title: "Remember by doing.", text: "Pulling an answer from memory teaches you more than reading it again." },
  { tag: "Progress", title: "Notice the little wins.", text: "Every finished review is a step you can see." },
  { tag: "Consistency", title: "Grow at your own pace.", text: "Short, regular sessions matter more than one long night." },
];

const sectionTitle = "text-[32px] font-semibold leading-[1.08] tracking-[-.038em] text-balance md:text-[44px] xl:text-[52px]";
const primaryButton = buttonClassNames({ variant: "primary", size: "md", className: "mt-6 min-h-12 rounded-full px-7 py-3 text-center text-sm font-semibold md:text-base" });

export function LandingPageContent() {
  return <div className="bg-secondary-surface text-foreground" id="home">
    <a className="absolute left-4 top-3 z-50 -translate-y-[180%] bg-surface px-5 py-3 focus:translate-y-0 focus:outline-3 focus:outline-primary" href="#main-content">Skip to content</a>
    <LandingNav homepage />
    <main id="main-content" tabIndex={-1} className="bg-secondary-surface">
      <div className="w-full p-2.5 md:p-4 xl:p-5">
        <LandingHero />
        <div className="relative z-10 -mt-12 w-full rounded-[28px] bg-background shadow-[0_-12px_32px_rgb(48_38_43_/_7%)] md:-mt-16 md:rounded-[36px] xl:-mt-24 xl:rounded-[48px]">
          <div className={`${homepageContentGridClassName} @container/home space-y-16 py-10 md:space-y-24 md:py-16 xl:space-y-32 xl:py-24`}>
            <section id="features" aria-labelledby="product-heading" className="scroll-mt-24">
              <HomeProductSpread />
            </section>

            <section id="why-abii" aria-labelledby="why-heading" className="scroll-mt-24 rounded-[32px] bg-foreground p-6 text-background md:p-10 xl:rounded-[44px] xl:p-14">
              <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:gap-14">
                <ScrollReveal revealOnFocus>
                  <p className="text-sm font-semibold text-primary">Our approach to learning</p>
                  <h2 id="why-heading" className="mt-5 text-[36px] font-semibold leading-[1.08] tracking-[-.038em] md:text-[52px] xl:text-[68px]">
                    <span className="block">Don&apos;t just read it.</span>
                    <span className="block text-primary">Remember it.</span>
                  </h2>
                  <p className="mt-6 max-w-[50ch] text-[15px] leading-[1.7] text-background/85 md:text-[17px]">Reading your notes is a good start, but lasting understanding takes more than familiarity. Active recall challenges you to retrieve what you&apos;ve learned without looking at the answer.</p>
                  <div className="mt-8 border-t border-background/20 pt-6">
                    <h3 className="text-[22px] font-semibold">Why Abii exists</h3>
                    <p className="mt-2.5 max-w-[50ch] text-[15px] leading-[1.7] text-background/85">Between scattered notes, endless rereading, and figuring out what to study next, learning can sometimes feel harder than it needs to be. That&apos;s why Abii exists: to bring a little clarity to your study routine.</p>
                  </div>
                </ScrollReveal>
                <ScrollReveal preset="image" delay={0.12}>
                  <SceneArt scene="night" label="Abii in a nightcap studying by a night window" className="aspect-[16/15] h-auto w-full rounded-3xl xl:rounded-[30px]" />
                </ScrollReveal>
              </div>
            </section>

            <section id="how-abii-works" aria-labelledby="how-heading" className="scroll-mt-24">
              <div className="text-center">
                <ScrollReveal><h2 id="how-heading" className={sectionTitle}>A little structure. A lot of progress.</h2></ScrollReveal>
                <ScrollReveal delay={0.12}><p className="mx-auto mt-4 max-w-[60ch] text-[15px] leading-[1.7] text-muted md:text-[17px]">Getting started with Abii is simple. Create your study space, challenge what you know, and watch your learning grow one review at a time.</p></ScrollReveal>
              </div>
              <StaggerContainer as="ol" stagger={0.12} className="mt-8 grid gap-4 lg:grid-cols-3 lg:gap-5 xl:mt-14">
                {steps.map((step, index) => <StaggerItem as="li" index={index} key={step.scene}>
                  <article className="flex h-full flex-col gap-5 rounded-[28px] border border-border bg-surface p-3 pb-7 transition-transform duration-300 hover:-translate-y-1.5 motion-reduce:transform-none xl:rounded-[34px]">
                    <SceneArt scene={step.scene} label={step.label} className="aspect-[21/17] h-auto w-full rounded-[18px] xl:rounded-3xl" />
                    <div className="px-3">
                      <span className="text-sm font-bold text-primary">Step {index + 1}</span>
                      <h3 className="mt-2 text-[22px] font-semibold xl:text-2xl">{step.title}</h3>
                      <p className="mt-2 text-[15px] leading-[1.65] text-muted">{step.text}</p>
                    </div>
                  </article>
                </StaggerItem>)}
              </StaggerContainer>
            </section>

            <section aria-labelledby="beliefs-heading">
              <ScrollReveal><h2 id="beliefs-heading" className="pb-8 text-[30px] font-semibold tracking-[-.03em] md:text-[40px]">What we believe</h2></ScrollReveal>
              <StaggerContainer as="ul" stagger={0.12}>
                {beliefs.map((belief, index) => <StaggerItem as="li" index={index} key={belief.tag} className="border-t border-border py-7 xl:py-9">
                  <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] md:gap-8 xl:grid-cols-[220px_minmax(0,1fr)_420px] xl:items-center xl:gap-10">
                    <span className="text-sm font-semibold text-primary">{belief.tag}</span>
                    <h3 className="text-[26px] font-semibold tracking-[-.03em] md:text-[32px] xl:text-[40px]">{belief.title}</h3>
                    <p className="text-[15px] leading-[1.7] text-muted max-xl:md:col-start-2 xl:text-base">{belief.text}</p>
                  </div>
                </StaggerItem>)}
              </StaggerContainer>
            </section>

            <section data-scene-stage aria-labelledby="cta-heading" className="relative overflow-hidden rounded-[32px] bg-secondary-surface lg:h-[440px] xl:rounded-[40px]">
              <div className="relative z-10 flex flex-col items-start justify-center px-6 pt-10 md:px-12 lg:h-full lg:max-w-[540px] lg:pl-[72px] lg:pr-0 lg:pt-0">
                <ScrollReveal><h2 id="cta-heading" className={sectionTitle}>A little progress starts here.</h2></ScrollReveal>
                <ScrollReveal delay={0.12}><p className="mt-4 max-w-[40ch] text-[15px] leading-[1.7] md:text-[17px]">Build better study habits, strengthen your memory, and make every study session count with Abii.</p></ScrollReveal>
                <ScrollReveal preset="button" delay={0.24}><Link href="/register" aria-label="Start Learning with Abii: Create an account" className={primaryButton}>Start Learning with Abii</Link></ScrollReveal>
              </div>
              <div className="relative aspect-[10/9] overflow-hidden md:aspect-[16/9] lg:absolute lg:inset-0 lg:aspect-auto">
                <SceneArt scene="cta" label="Abii welcoming you with open arms" preserveAspectRatio="xMaxYMax slice" className="absolute bottom-0 left-[-100%] h-auto w-[200%] max-w-none md:left-[-40%] md:w-[140%] lg:inset-0 lg:h-full lg:w-full" />
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
    <LandingFooter homepage />
  </div>;
}
