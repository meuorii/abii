export const settingsLayout = {
  workspace: "mx-auto grid w-full min-w-0 gap-5 p-4 sm:p-6 md:gap-6 xl:py-7",
  card: "@container/settings-card min-w-0 rounded-[20px] bg-surface p-5 md:rounded-3xl md:p-6 xl:p-8",
  heading: "text-xl leading-tight font-semibold text-foreground md:text-[22px] xl:text-2xl",
  description: "mt-2 text-[13px] leading-snug text-muted md:text-sm",
  content: "mt-6 min-w-0 md:mt-7 xl:mt-8",
  trio: "grid min-w-0 gap-6 @min-[590px]/settings-card:grid-cols-3 @min-[590px]/settings-card:gap-5 xl:@min-[590px]/settings-card:gap-6",
  field: "grid min-w-0 content-start gap-2 @min-[590px]/settings-card:row-span-3 @min-[590px]/settings-card:grid-rows-subgrid",
  label: "text-sm leading-snug font-semibold wrap-anywhere text-foreground md:text-[15px] xl:text-base",
  help: "text-xs leading-snug wrap-anywhere text-muted md:text-[13px]",
  control: "min-h-11 rounded-xl text-sm xl:min-h-12",
  button: "min-h-11! max-w-full rounded-xl! text-sm wrap-anywhere xl:min-h-12!",
  input: "min-h-11 w-full min-w-0 rounded-xl border border-border bg-surface px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary-hover disabled:opacity-60 xl:min-h-12",
  footer: "mt-6 flex min-w-0 flex-col items-stretch gap-3 border-t border-border pt-4 @min-[500px]/settings-card:flex-row @min-[500px]/settings-card:items-center @min-[500px]/settings-card:justify-between",
  soundControls: "flex min-w-0 items-stretch gap-2 md:gap-3",
  soundPreview: "min-h-11! min-w-11! shrink-0 px-0! xl:min-h-12! xl:min-w-12!",
  switchTarget: "grid h-11 w-12 shrink-0 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-hover",
  groupHeading: "text-base leading-tight font-semibold text-foreground md:text-[17px] xl:text-lg",
  notificationGroups: "grid min-w-0 items-start gap-8 @min-[620px]/settings-card:grid-cols-2 xl:@min-[620px]/settings-card:gap-10",
  notificationRow: "grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 py-4 md:gap-x-5 xl:gap-x-6 xl:py-[18px]",
  notificationTime: "col-span-full mt-4 grid min-w-0 gap-2",
  managementRow: "flex min-w-0 flex-col items-start gap-3 py-4 md:py-[18px] xl:py-5 @min-[520px]/settings-card:flex-row @min-[520px]/settings-card:items-center @min-[520px]/settings-card:justify-between @min-[520px]/settings-card:gap-6 xl:@min-[520px]/settings-card:gap-8",
  modalGrid: "grid min-w-0 items-start gap-6 xl:gap-8 @min-[470px]/settings-modal:grid-cols-2",
} as const;

export const notificationSettingGroups = [
  { id: "study-reminders", title: "Study Reminders", types: ["flashcards_due", "study_streak", "unfinished_quiz", "daily_study_reminder", "study_inactivity"] },
  { id: "achievements-updates", title: "Achievements & Updates", types: ["badge_unlocked", "quiz_milestone", "weekly_progress", "whats_new", "account_security"] },
] as const;
