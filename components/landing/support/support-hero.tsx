import { getImageProps } from "next/image";
import { PageEntry } from "@/components/motion/page-entry";
import { homepageContentGridClassName } from "../home-layout";

const desktopArtwork = getImageProps({ src: "/landing/support/support-hero.png", alt: "", width: 1672, height: 941, quality: 95, sizes: "calc(100vw - 40px)" }).props;
const tabletArtwork = getImageProps({ src: "/landing/support/support-hero-tablet.png", alt: "", width: 1252, height: 939, quality: 95, sizes: "calc(100vw - 32px)" }).props;
const mobileArtwork = getImageProps({ src: "/landing/support/support-hero-mobile.png", alt: "", width: 626, height: 939, quality: 95, sizes: "calc(100vw - 20px)" }).props;

export function SupportHero() {
  return (
    <section aria-labelledby="support-title" className="relative isolate grid rounded-[20px] bg-secondary-surface max-md:min-h-[clamp(520px,75svh,680px)] md:aspect-[4/3] md:rounded-3xl xl:aspect-video xl:rounded-[28px]">
      {/* Clip the top of the artwork only. The editorial surface covers the square lower edge. */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-t-[20px] md:rounded-t-3xl xl:rounded-t-[28px]">
        <PageEntry aria-hidden="true" className="absolute inset-0" distance={0} duration={0.95}>
          <picture>
            <source media="(width < 768px)" srcSet={mobileArtwork.srcSet} sizes={mobileArtwork.sizes} />
            <source media="(768px <= width < 1280px)" srcSet={tabletArtwork.srcSet} sizes={tabletArtwork.sizes} />
            <img {...desktopArtwork} alt="" fetchPriority="high" loading="eager" className="absolute inset-0 size-full object-cover object-center max-md:object-left-top" />
          </picture>
        </PageEntry>
      </div>
      <div className="relative pb-12 pt-[calc(88px+env(safe-area-inset-top))] md:pb-10 md:pt-[calc(104px+env(safe-area-inset-top))] xl:flex xl:items-center xl:pb-12">
        <div className={homepageContentGridClassName}>
          <div className="@container/support-cover w-full max-w-[16rem] md:max-w-[43%] xl:max-w-[50%]">
            <PageEntry delay={0.12}>
              <h1 id="support-title" className="text-[clamp(28px,13cqi,32px)] font-bold leading-[1.1] tracking-[-.03em] [overflow-wrap:anywhere] md:text-[clamp(40px,12.5cqi,56px)] md:leading-[1.08] md:tracking-[-.035em] xl:text-[clamp(64px,12.5cqi,80px)] xl:leading-[1.05] xl:tracking-[-.04em]">
                A little help, <span className="block max-w-[12ch] text-primary">whenever you need it.</span>
              </h1>
            </PageEntry>
            <PageEntry delay={0.3} distance={17} duration={0.75}>
              <p className="mt-3 max-w-[32ch] text-[clamp(13px,5.5cqi,14px)] leading-[1.5] text-muted md:hidden">Find helpful guides and answers, or reach out whenever you need a hand.</p>
              <p className="mt-4 hidden max-w-[46ch] text-[15px] leading-[1.55] text-muted md:block xl:mt-6 xl:text-base xl:leading-[1.65]">Find helpful guides, answers to common questions, and a friendly way to reach us whenever you need a hand.</p>
            </PageEntry>
          </div>
        </div>
      </div>
    </section>
  );
}
