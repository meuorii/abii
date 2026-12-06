import Image from "next/image";
import Link from "next/link";
import { LandingNav } from "./landing-nav";
import { LandingHero } from "./landing-hero";
import { LandingFooter } from "./landing-footer";
import { HomeProductSpread } from "./home-product-spread";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/motion/scroll-reveal";
import { buttonClassNames } from "@/components/ui/button";
import { homepageContentGridClassName } from "./home-layout";

const steps = [
  { image: "1%20organize.png", category: "Organize", title: "Make it yours.", description: ["Create a study space that works the way you do. Organize your subjects into folders, divide lessons into focused topics, and turn important concepts into personalized flashcards.", "From simple definitions to detailed enumeration questions, build a collection of study materials that is easy to navigate, manage, and revisit whenever you need it."], alt: "Abii organizing study cards at a desk" },
  { image: "2%20practice.png", category: "Practice", title: "Put your memory to work.", description: ["Challenge yourself to remember what you’ve learned instead of simply rereading your notes. Choose from different review modes, including multiple choice, identification, true or false, and enumeration-based practice.", "Receive immediate answer feedback, revisit difficult questions, and review flashcards that are due for practice. Learn at your own pace while gradually strengthening your recall."], alt: "Abii thinking through a flashcard answer" },
  { image: "3%20progress.png", category: "Progress", title: "See what sticks.", description: ["Understand how your learning develops through mastery tracking, review accuracy, study activity, and subject-level performance. Discover which topics you’re comfortable with and which flashcards need more attention.", "Build consistent study habits, celebrate your milestones with achievement badges, and use your progress insights to make each upcoming review session more purposeful."], alt: "Abii celebrating learning progress beside a tablet" },
];

const primaryButton = buttonClassNames({ variant: "primary", size: "md", className: "mt-5 min-h-11 rounded-full px-6 py-2.5 text-center text-sm font-semibold md:mt-6" });

function HomeFrame({ children }: { children: React.ReactNode }) {
  return <div className="w-full p-2.5 md:p-4 xl:p-5">{children}</div>;
}

export function LandingPageContent() {
  return <div className="bg-secondary-surface text-foreground" id="home">
    <a className="absolute left-4 top-3 z-50 -translate-y-[180%] bg-surface px-5 py-3 focus:translate-y-0 focus:outline-3 focus:outline-primary" href="#main-content">Skip to content</a>
    <LandingNav homepage />
    <main id="main-content" tabIndex={-1} className="bg-secondary-surface">
      <HomeFrame>
        <LandingHero />
        <div className="relative z-10 -mt-11 w-full rounded-[24px] bg-background md:-mt-8 md:rounded-[28px] xl:-mt-12 xl:rounded-[32px]">
          <div className={`${homepageContentGridClassName} @container/home space-y-10 py-5 md:space-y-12 md:py-8 xl:space-y-16 xl:py-12`}>
            <section id="features" aria-labelledby="product-heading" className="scroll-mt-24">
              <HomeProductSpread />
            </section>

            <section id="why-abii" aria-labelledby="why-heading" className="border-t border-border py-7 md:py-10 xl:py-16">
              <div className="grid grid-cols-1 md:grid-cols-8 xl:grid-cols-12">
                <ScrollReveal revealOnFocus className="md:col-span-8 xl:col-span-12">
                  <div className="@container/manifesto w-full">
                    <p className="mb-4 text-[13px] text-muted md:mb-5 md:text-sm xl:mb-6 xl:text-base">Our approach to learning.</p>
                    <h2 id="why-heading" className="text-[clamp(32px,12cqw,40px)] font-bold leading-[1.1] tracking-[-.035em] md:text-[clamp(48px,10.5cqw,64px)] md:leading-[1.08] md:tracking-[-.04em] xl:text-[clamp(64px,7.65cqw,96px)] xl:leading-[1.05] xl:tracking-[-.045em]"><span className="block text-foreground">Don&apos;t just read it.</span><span className="block text-primary">Remember it.</span></h2>
                  </div>
                </ScrollReveal>
                <ScrollReveal delay={0.12} revealOnFocus className="mt-5 md:col-start-3 md:col-span-6 md:mt-6 xl:col-start-8 xl:col-span-5 xl:mt-8">
                  <div className="grid gap-3 text-[15px] leading-[1.65] text-muted md:gap-3.5 md:text-base xl:gap-4 xl:text-lg">
                    <p>Reading your notes is a good start, but lasting understanding takes more than familiarity. Active recall challenges you to retrieve what you&apos;ve learned without looking at the answer.</p>
                    <p>Abii helps you discover what you know, identify what needs more attention, and strengthen your understanding one question at a time.</p>
                  </div>
                </ScrollReveal>
              </div>
            </section>

            <section id="how-abii-works" aria-labelledby="how-heading" className="scroll-mt-24">
              <ScrollReveal><h2 id="how-heading" className="text-[28px] font-bold leading-[1.1] tracking-[-.03em] md:text-[32px] xl:text-[40px]">A little structure. A lot of progress.</h2></ScrollReveal>
              <ScrollReveal delay={0.12}><p className="mt-4 max-w-[70ch] text-sm leading-[1.65] text-muted md:text-base md:leading-[1.7] xl:text-lg xl:leading-[1.7]">Getting started with Abii is simple. Create your study space, challenge what you know, and watch your learning grow one review at a time.</p></ScrollReveal>
              <StaggerContainer as="ol" stagger={0.12} className="mt-8 grid grid-cols-1 gap-y-0">
                {steps.map((step, index) => <StaggerItem as="li" className={`grid min-w-0 items-center gap-5 border-border md:@min-[40rem]/home:grid-cols-2 md:gap-6 xl:gap-8 ${index === 0 ? "border-b pb-6 xl:pb-8" : index === 1 ? "border-b py-6 xl:py-8" : "pt-6 xl:pt-8"}`} index={index} key={step.category}>
                  <figure className={`min-w-0 ${index === 1 ? "md:@min-[40rem]/home:order-2" : ""}`}><Image className="aspect-[4/3] h-auto w-full rounded-xl object-cover md:rounded-[14px] xl:rounded-2xl" src={`/landing/home/${step.image}`} alt={step.alt} width={1448} height={1086} sizes="(width < 768px) calc(100vw - 60px), (width < 1280px) calc((100vw - 120px) / 2), (max-width: 1639px) calc(50vw - 20px - clamp(48px,5vw,80px) - 16px), 704px" /></figure>
                  <div className={`min-w-0 text-left ${index === 1 ? "md:@min-[40rem]/home:order-1" : ""}`}>
                    <div className="mb-3 flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-lg font-semibold text-primary-foreground">{index + 1}</span><span className="text-sm font-semibold text-primary">{step.category}</span></div>
                    <h3 className="text-[22px] font-semibold leading-[1.15] tracking-[-.02em] md:text-[26px] xl:text-[32px]">{step.title}</h3>
                    <div className="mt-3 grid gap-3 text-sm leading-[1.65] text-muted md:gap-3.5 md:text-base md:leading-[1.7] xl:gap-4 xl:text-lg xl:leading-[1.7]">{step.description.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div>
                  </div>
                </StaggerItem>)}
              </StaggerContainer>
            </section>

            <section aria-labelledby="cta-heading" className="rounded-2xl bg-secondary-surface md:min-h-[280px] md:rounded-[20px] xl:min-h-[320px] xl:rounded-3xl">
              <div className="grid grid-cols-1 gap-5 md:min-h-[280px] md:@min-[40rem]/home:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-6 xl:min-h-[320px] xl:gap-8">
                <div className="flex min-w-0 flex-col justify-center p-5 md:p-8 xl:p-12">
                  <ScrollReveal><h2 id="cta-heading" className="text-[32px] font-bold leading-[1.12] tracking-[-.03em] md:text-[40px] xl:text-[56px]">A little progress starts <span className="text-primary">here.</span></h2></ScrollReveal>
                  <ScrollReveal delay={0.12}><p className="mt-3 text-base leading-[1.65] text-muted md:mt-3.5 md:text-[17px] xl:mt-4 xl:text-xl">Build better study habits, strengthen your memory, and make every study session count with Abii.</p></ScrollReveal>
                  <ScrollReveal preset="button" delay={0.24}><Link href="/register" aria-label="Start Learning with Abii: Create an account" className={primaryButton}>Start Learning with Abii</Link></ScrollReveal>
                </div>
                <ScrollReveal preset="image" delay={0.24} className="flex min-h-0 min-w-0 items-end justify-center xl:justify-end">
                  <Image className="h-auto w-[min(100%,280px)] object-contain object-bottom xl:h-full xl:max-h-[320px] xl:w-full" src="/landing/home/cta-mascot.png" alt="Abii welcoming you to your study journey" width={1254} height={1254} sizes="(width < 768px) min(280px, calc(100vw - 60px)), (width < 1280px) min(280px, calc((100vw - 120px) * .4)), 320px" />
                </ScrollReveal>
              </div>
            </section>
          </div>
        </div>
      </HomeFrame>
    </main>
    <LandingFooter homepage />
  </div>;
}
