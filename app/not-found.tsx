import type { Metadata } from "next";
import Link from "next/link";
import { SceneArt } from "@/components/landing/scene/scene-art";
import { PageEntry } from "@/components/motion/page-entry";

export const metadata: Metadata = { title: "Page not found — Abii" };

const buttonClassName = "inline-flex min-h-[52px] items-center justify-center rounded-full px-6 text-sm font-bold transition-transform hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0 md:px-7 md:text-base lg:min-h-[max(44px,calc(52*var(--u)))] lg:px-[calc(28*var(--u))] lg:text-[length:max(13px,calc(16*var(--u)))]";

export default function NotFound() {
  return (
    // From lg up, --u is one pixel of the approved 1440x900 artboard, so text, art and wave scale together.
    <main data-scene-stage className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-background text-foreground lg:h-dvh lg:min-h-[560px] lg:[--u:min(0.0694444vw,0.1111111dvh)]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 flex h-[18dvh] flex-col lg:top-[calc(50%+240*var(--u))] lg:h-auto">
        <svg viewBox="0 690 1440 210" preserveAspectRatio="none" className="h-full w-full fill-secondary-surface lg:h-[calc(210*var(--u))] lg:shrink-0">
          <path d="M0 742C260 690 520 690 760 735S1220 800 1440 716V900H0Z" />
        </svg>
        <div className="-mt-px hidden flex-1 bg-secondary-surface lg:block" />
      </div>

      <div className="mx-auto flex w-full max-w-[1296px] flex-1 flex-col justify-between gap-8 px-6 pb-[calc(32px+env(safe-area-inset-bottom))] pt-[calc(64px+env(safe-area-inset-top))] md:px-12 lg:contents">
        <div className="lg:absolute lg:inset-y-0 lg:left-[calc(50%-600*var(--u))] lg:flex lg:w-[calc(470*var(--u))] lg:flex-col lg:justify-center">
          <PageEntry className="max-lg:text-center">
            <h1 className="text-[40px] font-extrabold leading-[1.05] tracking-[-.04em] md:text-[56px] lg:text-[length:calc(68*var(--u))]">
              This page<br /><span className="text-primary">wandered off.</span>
            </h1>
            <p className="mt-4 text-[15px] leading-[1.7] max-lg:mx-auto max-lg:max-w-[44ch] md:text-lg lg:mt-[calc(22*var(--u))] lg:text-[length:max(14px,calc(18*var(--u)))]">
              Abii looked everywhere but couldn&apos;t find it. Let&apos;s get you back to studying.
            </p>
            <div className="mt-6 flex flex-wrap gap-3 max-lg:justify-center lg:mt-[calc(30*var(--u))]">
              <Link data-cheer href="/" className={`${buttonClassName} bg-primary text-white`}>Back to Home</Link>
              <Link href="/support" className={`${buttonClassName} border border-border bg-white`}>Go to Support</Link>
            </div>
          </PageEntry>
        </div>

        <SceneArt scene="notfound" preserveAspectRatio="xMidYMax meet" label="Abii with a magnifying glass in front of a big 404" className="mx-auto h-auto max-h-[55dvh] w-full max-w-[560px] lg:absolute lg:left-[calc(50%-130*var(--u))] lg:top-[calc(50%-350*var(--u))] lg:m-0 lg:h-[calc(740*var(--u))] lg:max-h-none lg:w-[calc(850*var(--u))] lg:max-w-none" />
      </div>
    </main>
  );
}
