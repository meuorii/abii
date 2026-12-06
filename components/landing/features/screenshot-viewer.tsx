"use client";

import Image from "next/image";
import { Maximize, X } from "lucide-react";
import { useId, useRef, useState, type MouseEvent } from "react";

type Props = {
  src: string;
  alt: string;
  width: number;
  height: number;
  title: string;
};

export function ScreenshotViewer({ src, alt, width, height, title }: Props) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const pointerStartedOutside = useRef(false);
  const titleId = useId();

  const openViewer = () => {
    const node = dialog.current;
    if (!node || node.open) return;
    pointerStartedOutside.current = false;
    node.showModal();
    setOpen(true);
  };

  const restoreFocus = () => {
    if (dialog.current?.open) return;
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };

  const isBackdrop = (event: MouseEvent<HTMLDialogElement>) => {
    const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
    return event.target === event.currentTarget &&
      (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom);
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="inline-flex min-h-11 min-w-11 items-center gap-2 text-xs font-semibold text-primary underline-offset-4 transition-colors hover:text-primary-hover hover:underline active:text-primary-active focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:text-[13px]"
        aria-label={`View full size: ${title}`}
        aria-haspopup="dialog"
        onClick={openViewer}
      >
        View full size <Maximize aria-hidden="true" className="size-3.5 shrink-0" />
      </button>
      <dialog
        ref={dialog}
        className="fixed inset-0 m-auto max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-[1500px] overflow-auto overscroll-contain rounded-xl border border-border bg-background p-3 text-foreground backdrop:bg-[rgb(34_27_31_/_78%)] sm:max-h-[calc(100dvh-1.5rem)] sm:w-[calc(100%-1.5rem)] md:rounded-2xl md:p-4"
        aria-labelledby={titleId}
        onClose={restoreFocus}
        onPointerDown={(event) => { pointerStartedOutside.current = isBackdrop(event); }}
        onClick={(event) => {
          if (pointerStartedOutside.current && isBackdrop(event)) event.currentTarget.close();
          pointerStartedOutside.current = false;
        }}
      >
        <header className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <h2 id={titleId} className="text-base font-bold md:text-xl">{title}</h2>
            <p className="mt-1 text-xs text-muted md:text-sm">Full-size product screenshot</p>
          </div>
          <button type="button" className="grid size-11 shrink-0 place-items-center rounded-xl border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" aria-label="Close full-size image" onClick={() => dialog.current?.close()}>
            <X aria-hidden="true" />
          </button>
        </header>
        {open && (
          <Image className="mx-auto block h-auto max-h-[calc(100dvh-6rem)] w-auto max-w-full object-contain" src={src} alt={alt} width={width} height={height} unoptimized />
        )}
      </dialog>
    </>
  );
}
