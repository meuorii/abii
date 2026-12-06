import Image, { getImageProps } from "next/image";
import type { ReactNode } from "react";
import { PageEntry } from "@/components/motion/page-entry";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/motion/scroll-reveal";
import { homepageContentGridClassName } from "../home-layout";
import { LandingFooter } from "../landing-footer";
import { LandingNav } from "../landing-nav";
import { featureHeading, screenshotClass, sectionSpacing, supportingCopy } from "./feature-styles";
import { ReviewGallery } from "./review-gallery";
import { ScreenshotViewer } from "./screenshot-viewer";
import { WorkspaceShowcase } from "./workspace-showcase";

const desktopArtwork = getImageProps({ src: "/landing/features/features-hero.png", alt: "", width: 1672, height: 941, quality: 95, sizes: "calc(100vw - 40px)" }).props;
const tabletArtwork = getImageProps({ src: "/landing/features/features-hero-tablet.png", alt: "", width: 1252, height: 939, quality: 95, sizes: "calc(100vw - 32px)" }).props;
const mobileArtwork = getImageProps({ src: "/landing/features/features-hero-mobile.png", alt: "", width: 626, height: 939, quality: 95, sizes: "calc(100vw - 20px)" }).props;

const flashcards = [
  {
    name: "Standard Flashcards", src: "creating-flashcard-standard.png", alt: "Standard flashcard form with fields for a question, hints, and an answer",
    description: "Turn definitions, important concepts, and key facts into simple questions and answers. Add helpful hints when needed and practice retrieving each answer from memory.",
  },
  {
    name: "Enumeration Flashcards", src: "creating-flashcard-enumeration.png", alt: "Enumeration flashcard form with multiple answer fields",
    description: "Break down information with multiple answers into organized lists. Practice recalling important items, processes, or categories without losing track of the individual parts.",
  },
];

const insights = [
  {
    title: "Subject and topic mastery",
    description: "See how your understanding develops across different subjects and topics. Identify the areas you've practiced and the concepts that still need attention.",
  },
  {
    title: "Study activity and streaks",
    description: "Recognize how regularly you study and reflect on your learning habits. Follow your activity as you build a routine that works for you.",
  },
  {
    title: "Quiz accuracy and performance",
    description: "Understand how you've performed during review sessions. Use your results to recognize strengths, revisit challenging flashcards, and decide what to practice next.",
  },
];

const badges = [
  { name: "Hello, Abii!", src: "hello-abi-unlocked.png" },
  { name: "Card Creator", src: "card-creator-unlocked.png" },
  { name: "Quiz Rookie", src: "quiz-rookie-unlocked.png" },
  { name: "Dedicated Otter", src: "dedicated-otter-unlocked.png" },
  { name: "Mastermind Abii", src: "mastermind-abii-unlocked.png" },
  { name: "Ultimate Scholar", src: "ultimate-scholar-unlocked.png" },
];

const mastheadSizes = {
  workspace: "text-[32px] md:text-[48px] xl:text-[64px]",
  flashcards: "text-[32px] md:text-[40px] xl:text-[56px]",
  practice: "text-[32px] md:text-[44px] xl:text-[64px]",
  progress: "text-[32px] md:text-[48px] xl:text-[64px]",
  achievements: "text-[30px] md:text-[40px] xl:text-[56px]",
};

function FeatureMasthead({ section, eyebrow, children, description }: {
  section: keyof typeof mastheadSizes;
  eyebrow: string;
  children: ReactNode;
  description: string;
}) {
  return (
    <ScrollReveal as="header">
      <p className="text-[13px] text-muted md:text-sm xl:text-base">{eyebrow}</p>
      <h2 id={`${section}-title`} className={`mt-4 font-bold leading-[1.12] tracking-[-.03em] md:mt-5 md:leading-[1.08] md:tracking-[-.035em] xl:mt-6 xl:leading-[1.05] xl:tracking-[-.04em] ${mastheadSizes[section]}`}>
        {children}
      </h2>
      <p className="mt-3 max-w-[68ch] text-sm leading-[1.65] text-muted md:mt-4 md:text-base xl:mt-5 xl:text-lg xl:leading-[1.7]">{description}</p>
    </ScrollReveal>
  );
}

function FeaturesHero() {
  return (
    <section aria-labelledby="features-title" className="relative isolate grid overflow-hidden rounded-[20px] bg-secondary-surface max-md:min-h-[clamp(520px,75svh,680px)] md:aspect-[4/3] md:rounded-3xl xl:aspect-video xl:rounded-[28px]">
      <PageEntry aria-hidden="true" className="pointer-events-none absolute inset-0" distance={0} duration={0.95}>
        <picture>
          <source media="(width < 768px)" srcSet={mobileArtwork.srcSet} sizes={mobileArtwork.sizes} />
          <source media="(768px <= width < 1280px)" srcSet={tabletArtwork.srcSet} sizes={tabletArtwork.sizes} />
          <img {...desktopArtwork} alt="" fetchPriority="high" loading="eager" className="absolute inset-0 size-full object-cover object-center max-md:object-left-top" />
        </picture>
      </PageEntry>
      <div className="relative pb-12 pt-[calc(88px+env(safe-area-inset-top))] md:pb-10 md:pt-[calc(104px+env(safe-area-inset-top))] xl:flex xl:items-center xl:pb-12">
        <div className={homepageContentGridClassName}>
          <div className="@container/feature-cover w-full max-w-[16rem] md:max-w-[43%] xl:max-w-[50%]">
            <PageEntry delay={0.12}>
              <h1 id="features-title" className="max-w-[16ch] text-[clamp(28px,13cqi,32px)] font-bold leading-[1.1] tracking-[-.03em] [overflow-wrap:anywhere] md:text-[clamp(40px,12.5cqi,56px)] md:leading-[1.08] md:tracking-[-.035em] xl:text-[clamp(64px,12.5cqi,80px)] xl:leading-[1.05] xl:tracking-[-.04em]">
                Everything you need to make <span className="text-primary">learning stick.</span>
              </h1>
            </PageEntry>
            <PageEntry delay={0.3} distance={17} duration={0.75}>
              <p className="mt-3 max-w-[34ch] text-[clamp(13px,5.5cqi,14px)] leading-[1.5] text-muted md:hidden">
                Organize your lessons, practice what you know, and see how far you&apos;ve come {"\u2014"} all with Abii.
              </p>
              <p className="mt-4 hidden max-w-[48ch] text-[15px] leading-[1.55] text-muted md:block xl:mt-6 xl:text-base xl:leading-[1.65]">
                Keep your study materials organized, turn knowledge into practice, and see how far you&apos;ve come all in one friendly space.
              </p>
            </PageEntry>
          </div>
        </div>
      </div>
    </section>
  );
}

function FeatureFlashcards() {
  return (
    <section aria-labelledby="flashcards-title">
      <FeatureMasthead section="flashcards" eyebrow="Flashcard creation" description="Turn what you've learned into study materials built for active recall. Create focused questions and answers for individual concepts, or organize more detailed information into enumeration flashcards. Build your collection at your own pace and revisit it whenever you're ready to practice.">
        Your notes, made easier <span className="text-primary">to remember.</span>
      </FeatureMasthead>
      <StaggerContainer as="ul" stagger={0.12} className={`grid gap-8 border-t border-border pt-5 md:pt-6 xl:gap-12 xl:pt-8 md:max-xl:@min-[62rem]/features:grid-cols-2 xl:grid-cols-2 ${sectionSpacing}`}>
        {flashcards.map(({ name, src, alt, description }, index) => {
          const image = `/landing/features/${src}`;
          return (
            <li key={src} className="relative min-w-0 not-first:before:absolute not-first:before:inset-x-0 not-first:before:-top-4 not-first:before:border-t not-first:before:border-border md:max-xl:@min-[62rem]/features:not-first:before:inset-y-0 md:max-xl:@min-[62rem]/features:not-first:before:left-[-1rem] md:max-xl:@min-[62rem]/features:not-first:before:right-auto md:max-xl:@min-[62rem]/features:not-first:before:border-t-0 md:max-xl:@min-[62rem]/features:not-first:before:border-l xl:not-first:before:inset-y-0 xl:not-first:before:left-[-1.5rem] xl:not-first:before:right-auto xl:not-first:before:border-t-0 xl:not-first:before:border-l">
              <figure className="grid items-start gap-5 md:gap-6 md:@min-[40rem]/features:grid-cols-[minmax(0,9fr)_minmax(0,11fr)]">
                <figcaption className="min-w-0 md:@min-[40rem]/features:col-start-2 md:@min-[40rem]/features:row-start-1">
                  <StaggerItem index={index}>
                    <h3 className={featureHeading}>{name}</h3>
                    <p className={`mt-2.5 md:mt-3 ${supportingCopy}`}>{description}</p>
                  </StaggerItem>
                </figcaption>
                <ScrollReveal preset="image" delay={index * 0.12} revealOnFocus className="w-full max-w-[320px] md:max-w-[280px] md:@min-[40rem]/features:col-start-1 md:@min-[40rem]/features:row-start-1">
                  <Image className={screenshotClass} src={image} alt={alt} width={810} height={1080} unoptimized />
                  <div className="mt-3 md:mt-4"><ScreenshotViewer src={image} alt={alt} width={810} height={1080} title={name} /></div>
                </ScrollReveal>
              </figure>
            </li>
          );
        })}
      </StaggerContainer>
    </section>
  );
}

function FeatureProgress() {
  const src = "/landing/features/progress.png";
  const alt = "Abii progress dashboard showing learning statistics, achievements, and study activity";
  return (
    <section aria-labelledby="progress-title">
      <FeatureMasthead section="progress" eyebrow="Your learning progress" description="Understand how your learning develops over time. Follow your mastery, recognize patterns in your study activity, and discover which subjects or topics deserve more attention. Use your progress as a guide to make every upcoming review session more purposeful.">
        Know what sticks. <span className="block text-primary">See what needs work.</span>
      </FeatureMasthead>
      <figure className={sectionSpacing}>
        <ScrollReveal preset="image"><Image className={screenshotClass} src={src} alt={alt} width={1920} height={1080} unoptimized /></ScrollReveal>
        <figcaption className="mt-3 flex md:justify-end">
          <ScreenshotViewer src={src} alt={alt} width={1920} height={1080} title="Learning Progress dashboard" />
        </figcaption>
      </figure>
      <StaggerContainer as="ul" stagger={0.12} className="mt-5 grid gap-5 border-t border-border pt-5 md:mt-6 md:gap-6 md:pt-6 xl:mt-8 xl:gap-x-8 xl:pt-8 md:@min-[58rem]/features:grid-cols-3">
        {insights.map(({ title, description }, index) => (
          <li key={title} className="relative min-w-0 not-first:before:absolute not-first:before:inset-x-0 not-first:before:-top-2.5 not-first:before:border-t not-first:before:border-border md:not-first:before:-top-3 md:@min-[58rem]/features:not-first:before:inset-y-0 md:@min-[58rem]/features:not-first:before:left-[-.75rem] md:@min-[58rem]/features:not-first:before:right-auto md:@min-[58rem]/features:not-first:before:border-t-0 md:@min-[58rem]/features:not-first:before:border-l xl:not-first:before:left-[-1rem]">
            <StaggerItem index={index}>
              <h3 className={featureHeading}>{title}</h3>
              <p className={`mt-2 md:mt-2.5 xl:mt-3 ${supportingCopy}`}>{description}</p>
            </StaggerItem>
          </li>
        ))}
      </StaggerContainer>
    </section>
  );
}

function FeatureAchievements() {
  return (
    <section aria-labelledby="achievements-title" className="grid items-start gap-y-6 md:gap-y-8 md:max-xl:@min-[52rem]/features:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] xl:grid-cols-12">
      <div className="min-w-0 md:max-xl:@min-[52rem]/features:pr-4 xl:col-span-5 xl:pr-6">
        <FeatureMasthead section="achievements" eyebrow="Celebrate your progress" description="Every study session is another opportunity to grow. Unlock achievement badges as you build your collection, practice what you've learned, and reach meaningful milestones. Celebrate the little wins along the way and recognize how far you've come, one study session at a time.">
          Little wins deserve a little <span className="text-primary">celebration.</span>
        </FeatureMasthead>
      </div>
      <StaggerContainer as="ul" stagger={0.12} className="grid min-w-0 grid-cols-2 gap-5 md:gap-6 md:@min-[40rem]/features:grid-cols-3 md:@min-[52rem]/features:border-l md:@min-[52rem]/features:border-border md:max-xl:@min-[52rem]/features:pl-4 xl:col-span-7 xl:gap-8 xl:pl-6">
        {badges.map(({ name, src }, index) => (
          <StaggerItem as="li" index={Math.min(index, 2)} key={src}>
            <figure className="text-center">
              <Image src={`/badges/unlocked/${src}`} alt="" width={1254} height={1254} sizes="(width < 768px) 104px, (width < 1280px) 120px, 144px" className="mx-auto h-auto w-full max-w-[104px] md:max-w-[120px] xl:max-w-[144px]" />
              <figcaption className="mt-2 text-xs font-semibold md:mt-2.5 md:text-[13px] xl:mt-3 xl:text-sm">{name}</figcaption>
            </figure>
          </StaggerItem>
        ))}
      </StaggerContainer>
    </section>
  );
}

export function FeaturesPageContent() {
  return (
    <div className="bg-secondary-surface text-foreground">
      <a className="absolute left-4 top-3 z-[70] -translate-y-[180%] bg-surface px-5 py-3 focus:translate-y-0 focus:outline-3 focus:outline-primary" href="#features-main">Skip to content</a>
      <LandingNav homepage />
      <main id="features-main" tabIndex={-1} className="w-full bg-secondary-surface p-2.5 md:p-4 xl:p-5">
        <FeaturesHero />
        <div className="relative z-10 -mt-11 w-full rounded-[24px] bg-background md:-mt-8 md:rounded-[28px] xl:-mt-12 xl:rounded-[32px]">
          <div className={`${homepageContentGridClassName} @container/features grid gap-y-14 py-8 [overflow-wrap:anywhere] md:gap-y-20 md:py-12 xl:gap-y-28 xl:py-16`}>
            <section aria-labelledby="workspace-title" className="min-w-0">
              <FeatureMasthead section="workspace" eyebrow="Your study workspace" description="From subject folders to individual flashcards, create a study library that works the way you do. Group related subjects, organize lessons into manageable topics, and keep your learning materials easy to find. Everything has its place, so you can spend less time looking for notes and more time practicing what you've learned.">
                A place for every <span className="text-primary">subject.</span>
              </FeatureMasthead>
              <WorkspaceShowcase />
            </section>
            <FeatureFlashcards />
            <section aria-labelledby="practice-title">
              <FeatureMasthead section="practice" eyebrow="Active recall" description="Go beyond rereading by actively retrieving what you've learned. Practice with different question types, receive answer feedback, and discover which concepts need more attention. Each review gives you another opportunity to strengthen your understanding.">
                Put your memory <span className="text-primary">to work.</span>
              </FeatureMasthead>
              <ReviewGallery />
            </section>
            <FeatureProgress />
            <FeatureAchievements />
          </div>
        </div>
      </main>
      <LandingFooter homepage />
    </div>
  );
}
