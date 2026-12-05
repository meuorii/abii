import Image from "next/image";
import Link from "next/link";
import { PageEntry } from "@/components/motion/page-entry";
import { buttonClassNames } from "@/components/ui/button";
import { homepageContentGridClassName } from "./home-layout";

const primaryButton = buttonClassNames({ variant: "primary", size: "md", className: "min-h-11 rounded-full px-[26px] py-2.5 text-sm font-semibold" });
const ghostButton = buttonClassNames({ variant: "ghost", size: "md", className: "min-h-11 rounded-full px-[18px] py-2.5 text-sm font-semibold" });

export function LandingHero() {
  return <section className="relative isolate grid overflow-hidden rounded-[20px] bg-secondary-surface md:rounded-3xl lg:rounded-[28px]" aria-labelledby="landing-title">
    <div className="relative order-last aspect-video w-full lg:order-first">
      <Image src="/landing/home/hero.png" alt="" aria-hidden="true" fill priority sizes="(max-width: 767px) calc(100vw - 20px), (max-width: 1023px) calc(100vw - 32px), calc(100vw - 40px)" className="object-contain object-center" />
    </div>
    <div className="relative z-10 order-first pt-[88px] md:pt-[104px] lg:absolute lg:inset-x-0 lg:top-0 lg:bottom-16 lg:flex lg:items-center lg:pt-0">
      <div className={homepageContentGridClassName}>
        <div className="@container/hero-copy w-full max-w-[35rem] md:max-w-full lg:max-w-[55%]">
          <PageEntry delay={0.12}><h1 id="landing-title" className="font-bold leading-[1.05] tracking-[-.04em]"><span className="block whitespace-nowrap text-[clamp(30px,10cqw,40px)] md:text-[clamp(44px,10cqw,56px)] lg:text-[clamp(64px,11.5cqw,80px)]">Learn a little.</span><span className="block whitespace-nowrap text-primary text-[clamp(30px,10cqw,40px)] md:text-[clamp(44px,10cqw,56px)] lg:text-[clamp(64px,11.5cqw,80px)]">Remember a lot.</span></h1></PageEntry>
          <PageEntry delay={0.3} distance={17} duration={0.75}><p className="mt-4 max-w-[48ch] text-sm leading-[1.65] text-muted md:mt-5 md:text-[15px] lg:mt-6 lg:text-base">Meet Abii, your friendly study buddy. Organize your learning, practice with active recall, and turn little study sessions into lasting knowledge all in one place.</p></PageEntry>
          <PageEntry delay={0.4} distance={12} duration={0.7}><div className="mt-6 flex flex-wrap gap-3 md:mt-6 lg:mt-7"><Link href="/register" className={primaryButton}>Get Started</Link><Link href="/features" className={ghostButton}>Explore Features</Link></div></PageEntry>
        </div>
      </div>
    </div>
  </section>;
}
