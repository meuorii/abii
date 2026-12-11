export const notificationSettingsHref = "/settings#notification-preferences";
export const notificationCenterHref = "/notifications";
export const NOTIFICATION_PAGE_SIZE = 6;
export const RECENT_NOTIFICATION_LIMIT = 9;
export const RECENT_VISIBLE_ROWS = 3;
export const NOTIFICATION_PANEL_WIDTH = 440;

const textAction = "inline-flex min-h-11 items-center justify-center rounded-lg px-2 text-sm font-semibold enabled:hover:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-hover disabled:cursor-not-allowed disabled:opacity-50";

export const notificationLayout = {
  workspace: "mx-auto grid w-full min-w-0 gap-5 p-4 sm:p-6 md:gap-6 xl:py-7",
  inbox: "@container/inbox min-w-0 rounded-[20px] bg-surface p-5 md:rounded-3xl md:p-6 xl:p-8",
  header: "flex min-w-0 flex-col gap-3 @min-[520px]/inbox:flex-row @min-[520px]/inbox:items-start @min-[520px]/inbox:justify-between",
  heading: "text-xl leading-tight font-semibold text-foreground md:text-[22px] xl:text-2xl",
  unreadCount: "mt-1 text-xs tabular-nums text-muted md:text-[13px]",
  headerActions: "flex min-w-0 shrink-0 items-center gap-2",
  ghost: `${textAction} text-foreground`,
  markAll: `${textAction} text-primary`,
  iconButton: "inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-hover disabled:opacity-50",
  filters: "mt-6 flex min-w-0 flex-nowrap gap-4 overflow-x-auto border-b border-border md:gap-6 xl:mt-8 xl:gap-7",
  filter: "inline-flex min-h-11 shrink-0 items-center border-b-[3px] px-1 text-[13px] whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-hover md:text-sm",
  groups: "space-y-6 pt-6 md:space-y-7 md:pt-7 xl:space-y-8 xl:pt-8",
  dateHeading: "mb-2 px-2 text-[13px] font-semibold text-muted md:text-sm",
  row: "grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)_0.5rem] items-start",
  inboxRow: "gap-3 px-2 py-5 md:gap-4 md:px-3 md:py-6 xl:gap-5",
  inboxAction: "group/inbox-row block w-full rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-active",
  inboxActionSurface: "pointer-events-none rounded-xl bg-surface motion-safe:group-active/inbox-row:scale-[0.99] motion-reduce:group-active/inbox-row:shadow-[0_2px_8px_rgba(48,38,43,0.08)] [@media(hover:hover)_and_(pointer:fine)]:group-hover/inbox-row:shadow-[0_6px_20px_rgba(48,38,43,0.08)] motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-hover/inbox-row:-translate-y-[2px] motion-safe:[@media(hover:hover)_and_(pointer:fine)]:transition-[translate,scale,box-shadow] motion-safe:[@media(hover:hover)_and_(pointer:fine)]:duration-200 ease-out",
  inboxActionIcon: "motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-hover/inbox-row:-translate-y-[2px] motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-hover/inbox-row:scale-[1.06] motion-safe:[@media(hover:hover)_and_(pointer:fine)]:transition-[translate,scale] motion-safe:[@media(hover:hover)_and_(pointer:fine)]:duration-200 ease-out",
  compactRow: "gap-3 p-4 sm:p-5",
  rowIcon: "grid shrink-0 place-items-center bg-secondary-surface",
  inboxIcon: "size-11 rounded-xl md:size-12 md:rounded-[14px] xl:size-14 xl:rounded-2xl",
  compactIcon: "size-11 rounded-[14px]",
  inboxTitle: "text-[15px] md:text-base",
  message: "mt-1.5 block text-sm leading-snug whitespace-pre-wrap wrap-anywhere text-muted md:mt-2",
  metadata: "mt-2 flex min-w-0 flex-wrap items-baseline gap-x-2 text-xs tabular-nums text-muted",
  indicator: "mt-1.5 grid w-2 justify-items-center",
  inboxDot: "size-[7px] rounded-full xl:size-2",
  compactDot: "size-[7px] rounded-full",
  empty: "px-3 py-10 text-center md:py-12",
  pagination: "mt-6 px-0! md:mt-8",
  panel: "fixed z-[100] flex w-[min(440px,calc(100vw-1rem))] origin-top-right flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-[0_16px_48px_rgba(47,41,48,0.16)] max-sm:right-2! max-sm:left-2 max-sm:w-auto max-sm:origin-top",
  panelHeader: "flex shrink-0 items-center justify-between gap-1 border-b border-border bg-surface p-3 max-[350px]:p-2 sm:p-4",
  panelScroll: "min-h-0 flex-initial overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-hover sm:[scrollbar-width:thin] sm:[scrollbar-color:color-mix(in_srgb,var(--muted)_48%,transparent)_transparent] sm:[&::-webkit-scrollbar]:w-1.5 sm:[&::-webkit-scrollbar-thumb]:rounded-full sm:[&::-webkit-scrollbar-thumb]:bg-muted/50",
  panelFooter: "flex shrink-0 items-center gap-2 border-t border-border p-3",
} as const;
