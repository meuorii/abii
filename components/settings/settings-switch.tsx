import { settingsLayout as layout } from "./settings-layout";

export function SettingsSwitch({ checked, labelledBy, describedBy, disabled, onToggle }: {
  checked: boolean; labelledBy: string; describedBy?: string; disabled?: boolean; onToggle: () => void;
}) {
  return <button type="button" role="switch" aria-checked={checked} aria-labelledby={labelledBy} aria-describedby={describedBy}
    disabled={disabled} onClick={onToggle} className={layout.switchTarget + " disabled:cursor-not-allowed disabled:opacity-60"}>
    <span aria-hidden="true" className={"relative h-7 w-12 rounded-full " + (checked ? "bg-primary" : "bg-border")}>
      <span className={"absolute top-1 size-5 rounded-full bg-surface motion-safe:transition-[left] motion-safe:duration-150 " + (checked ? "left-6" : "left-1")} />
    </span>
  </button>;
}
