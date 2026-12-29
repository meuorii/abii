"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { AbiiMascot } from "@/components/abii/abii-mascot";
import { toastConfig, type ToastKind } from "@/components/ui/toast-config";

export type ToastInput = {
  kind: ToastKind;
  title: string;
  message?: string;
  duration?: number;
  persistent?: boolean;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss?: () => void;
};

export type ToastRecord = ToastInput & { id: string; exiting?: boolean; paused?: boolean };

export function ToastCard({ item, onDismiss, onPause, onResume }: { item: ToastRecord; onDismiss: (id: string) => void; onPause: (id: string) => void; onResume: (id: string) => void }) {
  const config = toastConfig[item.kind];
  const StatusIcon = config.icon;
  // The admin workspace keeps the still mascot art, like its heroes and dialogs.
  const admin = usePathname()?.startsWith("/admin");
  return (
    <article
      className={`abii-toast relative isolate pointer-events-auto flex min-h-[124px] items-center overflow-hidden rounded-[20px] bg-[var(--toast-bg)] py-4 pr-14 pl-[138px] shadow-[0_8px_24px_rgba(48,38,43,0.07)] max-sm:min-h-[108px] max-sm:py-3 max-sm:pr-12 max-sm:pl-[104px] ${item.exiting ? "abii-toast-exit" : "abii-toast-enter"}`}
      style={{ "--toast-bg": config.background, "--toast-accent": config.accent, "--toast-label": config.labelColor, "--toast-duration": `${item.duration ?? config.duration}ms`, "--toast-progress-state": item.paused ? "paused" : "running" } as React.CSSProperties}
      role={item.kind === "error" || item.kind === "warning" ? "alert" : "status"}
      aria-atomic="true"
      onMouseEnter={() => onPause(item.id)}
      onMouseLeave={(event) => { if (!event.currentTarget.contains(document.activeElement)) onResume(item.id); }}
      onFocusCapture={() => onPause(item.id)}
      onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null) && !event.currentTarget.matches(":hover")) onResume(item.id); }}
    >
      <div className="pointer-events-none absolute bottom-0 left-1.5 h-[117px] w-[126px] max-sm:left-1 max-sm:h-[91px] max-sm:w-[98px]" aria-hidden="true">
        {admin
          ? <Image src={config.mascot} alt="" fill priority={false} sizes="(max-width: 640px) 100px, 126px" className="object-contain object-bottom" />
          : <AbiiMascot mood={`toast-${item.kind}`} label="" settle viewBox="130 40 1000 930" preserveAspectRatio="xMidYMax meet" className="h-full w-full" />}
      </div>
      <div className="relative min-w-0 flex-1">
        <div className="flex items-center gap-2 text-xs font-extrabold leading-[1.25] tracking-[0.045em] text-[var(--toast-label)] max-sm:gap-1.5 max-sm:text-[11px]"><StatusIcon className="size-[17px] shrink-0 max-sm:size-[15px]" strokeWidth={2.2} aria-hidden="true" /><span>{config.label}</span></div>
        <h2 className="mt-2 break-words text-base font-bold leading-[1.3] tracking-[-0.015em] text-foreground max-sm:mt-1.5 max-sm:text-[15px]">{item.title}</h2>
        {item.message && <p className="mt-1 break-words text-[13px] font-normal leading-[1.45] text-muted max-sm:text-xs max-sm:leading-[1.4]">{item.message}</p>}
        {item.actionLabel && item.onAction && <button className="mt-2.5 cursor-pointer border-0 bg-transparent p-0 text-[13px] font-bold text-[var(--toast-label)] underline underline-offset-[3px]" type="button" onClick={item.onAction}>{item.actionLabel}</button>}
      </div>
      <button type="button" aria-label="Dismiss notification" onClick={() => onDismiss(item.id)} className="absolute right-1.5 top-1.5 grid size-11 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-muted transition-[background-color,color] duration-[150ms] hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--toast-label)] motion-reduce:transition-none max-sm:right-0.5 max-sm:top-0.5"><X className="size-[18px]" strokeWidth={2.2} aria-hidden="true" /></button>
      {!item.persistent && !item.exiting && <span className="abii-toast-progress absolute bottom-0 left-[138px] right-5 h-[3px] origin-left scale-x-100 overflow-hidden rounded-sm bg-[var(--toast-accent)] animate-[abii-toast-progress_var(--toast-duration)_linear_forwards] [animation-play-state:var(--toast-progress-state)] max-sm:left-[104px] max-sm:right-4" aria-hidden="true" />}
    </article>
  );
}

