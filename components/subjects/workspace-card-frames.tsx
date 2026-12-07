import type { ReactNode } from "react";
import { materialCard, materialCardElevation } from "./workspace-layout";

const artworkMotion = "[transform-box:fill-box] origin-center motion-safe:transition-[translate,rotate] motion-safe:duration-[360ms] motion-safe:ease-[cubic-bezier(.2,.8,.25,1.12)]";
const rearPaperMotion = `${artworkMotion} motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-data-[card-hover]/material:translate-x-1 motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-data-[card-hover]/material:-translate-y-[7px] motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-data-[card-hover]/material:rotate-4`;
const frontPaperMotion = `${artworkMotion} motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-data-[card-hover]/material:-translate-x-1 motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-data-[card-hover]/material:-translate-y-[10px] motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-data-[card-hover]/material:-rotate-4`;
const rearDeckMotion = `${artworkMotion} motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-data-[card-hover]/material:translate-x-[7px] motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-data-[card-hover]/material:translate-y-0.5 motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-data-[card-hover]/material:rotate-4`;
const frontDeckMotion = `${artworkMotion} motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-data-[card-hover]/material:-translate-x-2 motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-data-[card-hover]/material:-translate-y-1 motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-data-[card-hover]/material:-rotate-4`;

export function FolderCardFrame({ loading = false, link, children }: {
  loading?: boolean;
  link?: ReactNode;
  children: ReactNode;
}) {
  const Frame = loading ? "div" : "article";
  // The papers extend into the pocket far enough to conceal their bottoms even at maximum lift.
  return <Frame className={`${materialCard.shell} relative isolate grid grid-cols-[minmax(0,1fr)] grid-rows-[9.375rem_1fr] @[22rem]:@max-[34rem]:min-h-[17.625rem] @[22rem]:@max-[34rem]:grid-rows-[8.4375rem_1fr] @[34rem]:grid-rows-[10.5rem_1fr] @[56rem]:grid-rows-[11.375rem_1fr] ${loading ? "bg-border" : `bg-primary ${materialCardElevation} motion-safe:has-[[data-card-action=folder]:active]:scale-[.985]`}`}>
    <div aria-hidden="true" data-folder-papers className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit]">
      <svg viewBox="0 0 224 220" preserveAspectRatio="none" className="absolute left-1/2 top-6 h-40 w-[min(84%,14rem)] -translate-x-1/2 overflow-visible @[22rem]:@max-[34rem]:top-3 @[22rem]:@max-[34rem]:h-36 @[22rem]:@max-[34rem]:w-[min(84%,9rem)] @[34rem]:h-44 @[56rem]:h-48">
        <g className={loading ? undefined : rearPaperMotion}>
          <rect x="119" y="21" width="86" height="208" rx="9" transform="rotate(10 162 114)" className="fill-background" />
        </g>
        <g className={loading ? undefined : frontPaperMotion}>
          <g transform="rotate(-9 79 108)">
            <rect x="25" y="12" width="108" height="214" rx="9" className="fill-surface stroke-border" />
            {!loading && <path d="M43 40h70M43 59h70M43 78h70M43 97h70M43 116h70" className="stroke-border" />}
          </g>
        </g>
      </svg>
    </div>
    <div aria-hidden="true" data-folder-pocket className="pointer-events-none relative z-10 col-start-1 row-start-2 rounded-b-[inherit] bg-secondary-surface">
      <svg viewBox="0 0 312 38" preserveAspectRatio="none" className="absolute inset-x-0 bottom-full -mb-px h-[2.375rem] w-full fill-secondary-surface @[22rem]:@max-[34rem]:h-7">
        <path d="M0 0H69Q87 0 102 18L122 37H312V38H0Z" />
      </svg>
    </div>
    {link}
    <div data-folder-content className="pointer-events-none relative z-30 col-start-1 row-start-2 flex min-w-0 flex-col justify-end gap-3 p-4 pt-6 @[22rem]:@max-[34rem]:p-3 @[22rem]:@max-[34rem]:pt-5 @[34rem]:p-5 @[34rem]:pt-6 @[56rem]:p-6">
      {children}
    </div>
  </Frame>;
}

export function TopicDeck({ loading = false, children }: { loading?: boolean; children: ReactNode }) {
  return <div className="relative grid h-29 shrink-0 place-items-center rounded-xl bg-secondary-surface @[22rem]:@max-[34rem]:h-26 @[34rem]:h-33 @[34rem]:rounded-2xl @[56rem]:h-36">
    <svg aria-hidden="true" viewBox="0 0 184 102" className="h-4/5 max-w-[74%] translate-y-1 overflow-visible">
      <g className={loading ? undefined : rearDeckMotion}>
        <rect x="59" y="24" width="103" height="65" rx="8" transform="rotate(10 111 57)" className={loading ? "fill-border" : "fill-primary/65"} />
      </g>
      <g className={loading ? undefined : frontDeckMotion}>
        <g transform="rotate(-9 73 51)">
          <rect x="18" y="16" width="110" height="72" rx="8" className="fill-surface stroke-border" />
          {!loading && <path d="M34 36h72M34 52h72M34 68h54" className="stroke-border" strokeWidth="4" strokeLinecap="round" />}
        </g>
      </g>
    </svg>
    <div className="absolute top-2 right-2">{children}</div>
  </div>;
}
