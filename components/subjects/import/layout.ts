import { checkboxClassName } from "@/components/ui/checkbox";

export const surface = "min-w-0 rounded-2xl bg-surface p-4 [overflow-wrap:anywhere] sm:rounded-[20px] sm:p-6";
export const importGrid = "grid min-w-0 grid-cols-12 gap-y-6 [&>*]:col-span-full [&>*]:min-w-0 md:gap-y-8";
export const utility = `w-full space-y-5 ${surface}`;
export const readingColumn = "w-full min-w-0 space-y-4";
export const dropArea = "grid min-h-[190px] min-w-0 place-content-center gap-3 rounded-2xl border border-dashed p-4 text-center";
export const pasteCanvas = "min-h-64 w-full min-w-0 resize-y rounded-xl border border-border bg-background p-4 text-base leading-7 wrap-anywhere focus-visible:outline-2 focus-visible:outline-primary-active md:min-h-80";
export const actions = "flex flex-col gap-3 @[32rem]:flex-row-reverse @[32rem]:flex-wrap";
export const heading = "text-xl font-bold tracking-tight text-foreground sm:text-2xl";
export const checkClass = `${checkboxClassName} size-4 shrink-0 indeterminate:border-primary indeterminate:bg-primary indeterminate:after:absolute indeterminate:after:inset-x-0.5 indeterminate:after:top-1.5 indeterminate:after:h-0.5 indeterminate:after:bg-surface`;
export const errorClass = "rounded-xl bg-error-bg p-3 text-sm leading-6 text-error-text [overflow-wrap:anywhere]";
export const warningClass = "rounded-xl bg-warning-bg p-3 text-sm leading-6 text-warning-text [overflow-wrap:anywhere]";
