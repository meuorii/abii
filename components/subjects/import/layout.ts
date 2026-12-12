import { checkboxClassName } from "@/components/ui/checkbox";

export const surface = "min-w-0 rounded-2xl bg-surface p-4 [overflow-wrap:anywhere] sm:rounded-[20px] sm:p-6";
export const utility = `mx-auto w-full max-w-[760px] space-y-5 ${surface}`;
export const readingColumn = "mx-auto w-full max-w-[1000px] space-y-4 @container/progress-card";
export const dropArea = "grid min-h-[190px] min-w-0 place-content-center gap-3 rounded-2xl border border-dashed p-4 text-center";
export const actions = "flex flex-col gap-3 @[32rem]:flex-row-reverse @[32rem]:flex-wrap";
export const heading = "text-xl font-bold tracking-tight text-foreground sm:text-2xl";
export const checkClass = `${checkboxClassName} size-4 shrink-0 indeterminate:border-primary indeterminate:bg-primary indeterminate:after:absolute indeterminate:after:inset-x-0.5 indeterminate:after:top-1.5 indeterminate:after:h-0.5 indeterminate:after:bg-surface`;
export const errorClass = "rounded-xl bg-error-bg p-3 text-sm leading-6 text-error-text [overflow-wrap:anywhere]";
export const warningClass = "rounded-xl bg-warning-bg p-3 text-sm leading-6 text-warning-text [overflow-wrap:anywhere]";
