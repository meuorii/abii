import { getImageProps } from "next/image";
import Link from "next/link";
import { PageEntry } from "@/components/motion/page-entry";
import { buttonClassNames } from "@/components/ui/button";
import { homepageContentGridClassName } from "./home-layout";

const primaryButton = buttonClassNames({ variant: "primary", size: "md", className: "group min-h-11 rounded-full px-[26px] py-2.5 text-sm font-semibold max-md:bg-transparent max-md:p-0 max-md:shadow-none max-md:hover:bg-transparent max-md:active:bg-transparent md:max-xl:px-4" });
const ghostButton = buttonClassNames({ variant: "ghost", size: "md", className: "min-h-11 rounded-full px-[18px] py-2.5 text-sm font-semibold max-md:p-0 max-md:text-[13px] max-md:underline-offset-4 max-md:hover:bg-transparent max-md:hover:underline max-md:active:bg-transparent md:max-xl:px-3" });

const desktopArtwork = getImageProps({ src: "/landing/home/hero.png", alt: "", width: 1672, height: 941, quality: 95, sizes: "calc(100vw - 40px)" }).props;
const tabletArtwork = getImageProps({ src: "/landing/home/hero-tablet.png", alt: "", width: 1252, height: 939, quality: 95, sizes: "calc(100vw - 32px)" }).props;
const mobileArtwork = getImageProps({ src: "/landing/home/hero-mobile.png", alt: "", width: 626, height: 939, quality: 95, sizes: "calc(100vw - 20px)" }).props;

export function LandingHero() {
  return <section className="relative isolate grid max-md:min-h-[clamp(520px,75svh,680px)] overflow-hidden rounded-[20px] bg-secondary-surface md:aspect-[4/3] md:rounded-3xl xl:aspect-video xl:min-h-[calc(100svh-40px)] xl:rounded-[28px]" aria-labelledby="landing-title">
    <picture className="pointer-events-none absolute inset-0 block h-full w-full">
      <source media="(width < 768px)" srcSet={mobileArtwork.srcSet} sizes="calc(100vw - 20px)" />
      <source media="(768px <= width < 1280px)" srcSet={tabletArtwork.srcSet} sizes="calc(100vw - 32px)" />
      <img {...desktopArtwork} alt="" aria-hidden="true" fetchPriority="high" loading="eager" className="absolute inset-0 h-full w-full object-cover max-md:object-top md:object-bottom xl:object-contain xl:object-center" />
    </picture>
    <div className="relative z-10 w-full pt-[88px] md:pb-10 md:pt-[104px] xl:flex xl:items-center xl:pb-16 xl:pt-0">
      <div className={homepageContentGridClassName}>
        <div className="@container/hero-copy w-full max-w-[35rem] md:max-w-[43%] xl:max-w-[55%]">
          <PageEntry delay={0.12}>
            <h1 id="landing-title" className="whitespace-nowrap text-[clamp(28px,8cqi,32px)] font-bold leading-[1.08] tracking-[-.04em] md:text-[min(12cqi,56px)] md:leading-[1.05] xl:text-[clamp(64px,11.5cqi,80px)]">
              <span className="block">Learn a little.</span>
              <span className="block text-primary">Remember a lot.</span>
            </h1>
          </PageEntry>
          <PageEntry delay={0.3} distance={17} duration={0.75}>
            <p className="mt-3 max-w-[38ch] text-[clamp(13px,3.5cqi,14px)] leading-[1.5] text-muted md:hidden">Your friendly study buddy for organizing lessons, practicing active recall, and building lasting knowledge.</p>
            <p className="mt-4 hidden max-w-[48ch] text-sm leading-[1.65] text-muted md:block md:text-[15px] md:max-xl:max-w-[78%] md:max-xl:leading-[1.55] xl:mt-6 xl:text-base">Meet Abii, your friendly study buddy. Organize your learning, practice with active recall, and turn little study sessions into lasting knowledge all in one place.</p>
          </PageEntry>
          <PageEntry delay={0.4} distance={12} duration={0.7}>
            <div className="mt-4 flex flex-wrap items-center gap-3 md:max-xl:mt-5 md:max-xl:gap-2 xl:mt-7">
              <Link href="/register" aria-label="Study with Abii: Create an account" className={primaryButton}>
                <span className="md:contents max-md:inline-flex max-md:min-h-10 max-md:items-center max-md:rounded-full max-md:bg-primary max-md:px-4 max-md:text-xs max-md:shadow-sm max-md:transition-colors max-md:group-hover:bg-primary-hover max-md:group-active:bg-primary-active">Study with Abii</span>
              </Link>
              <Link href="/features" aria-label="Discover Abii: Explore features" className={ghostButton}>Discover Abii</Link>
            </div>
          </PageEntry>
        </div>
      </div>
    </div>
  </section>;
}
