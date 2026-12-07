import { useId } from "react";
import type { LucideIcon } from "lucide-react";
import { setupChoiceGeometry } from "./review-layout";

export function SetupChoice({ name, value, selected, disabled = false, onSelect, icon: Icon, title, description, count, layout }: {
  name: string;
  value: string;
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
  icon: LucideIcon;
  title: string;
  description?: string;
  count?: string | number;
  layout: "filter" | "scope" | "mode";
}) {
  const id = useId();
  const row = layout === "filter";
  return (
    <label className={`group/choice relative ${setupChoiceGeometry.base} ${setupChoiceGeometry[layout]} transition-colors duration-200
      has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-hover has-[:focus-visible]:ring-offset-2
      motion-safe:transition-[translate,scale,box-shadow,background-color] motion-safe:ease-out
      ${selected ? "bg-secondary-surface" : "bg-background"}
      ${disabled ? "cursor-not-allowed" : "cursor-pointer motion-safe:active:scale-[.975] [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[0_4px_10px_rgba(111,58,79,.10)] motion-safe:[@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5"}`}>
      <input type="radio" name={name} value={value} checked={selected} disabled={disabled} onChange={onSelect}
        aria-labelledby={id + "-title"} aria-describedby={description || count !== undefined ? id + "-details" : undefined} className="sr-only" />
      <Icon aria-hidden="true" data-enabled={!disabled}
        className={`${setupChoiceGeometry.icon} transition-colors duration-200 motion-safe:transition-[rotate,scale,color] motion-safe:ease-out
          motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-hover/choice:data-[enabled=true]:-rotate-7
          motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-hover/choice:data-[enabled=true]:scale-[1.08]
          motion-safe:group-active/choice:data-[enabled=true]:scale-[.98]! ${selected ? "text-primary-active" : "text-primary"}`} />
      <span className={setupChoiceGeometry.copy}>
        <span className="grid text-sm leading-5 [overflow-wrap:anywhere] @[40rem]/review:text-base @[40rem]/review:leading-6">
          <span aria-hidden="true" className="invisible col-start-1 row-start-1 font-semibold">{title}</span>
          <span id={id + "-title"} className={`col-start-1 row-start-1 ${selected ? "font-semibold" : "font-medium"}`}>{title}</span>
        </span>
        {description && <span id={id + "-details"} className="text-sm leading-[1.6] text-muted [overflow-wrap:anywhere]">{description}{count !== undefined && <span className="sr-only">. {count}{row ? " flashcards" : ""}</span>}</span>}
      </span>
      {count !== undefined && <span id={description ? undefined : id + "-details"}
        className={`max-w-full font-semibold tabular-nums [overflow-wrap:anywhere] ${row ? "shrink-0 text-right text-base" : "mt-auto text-xs @[40rem]/review:text-sm"} ${selected ? "text-primary-active" : "text-muted"}`}>{count}</span>}
    </label>
  );
}
