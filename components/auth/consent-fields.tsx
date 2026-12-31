import Link from "next/link";
import { checkboxClassName } from "@/components/ui/checkbox";
import type { AgeGroup } from "@/lib/legal";
import type { AuthFieldErrors } from "@/lib/auth/validation";

export type Consent = { ageGroup: AgeGroup | ""; acceptTerms: boolean; guardianConfirmed: boolean };
export const emptyConsent: Consent = { ageGroup: "", acceptTerms: false, guardianConfirmed: false };

const row = "flex min-h-12 cursor-pointer items-start gap-4 py-3 text-[15px] leading-6 text-foreground";
const box = checkboxClassName + " mt-1 size-4 shrink-0";
const link = "font-semibold text-primary underline underline-offset-4 hover:text-primary-hover";

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? <p id={id} className="text-sm text-error-text">{message}</p> : null;
}

export function ConsentFields({ value, onChange, errors, disabled }: { value: Consent; onChange: (value: Consent) => void; errors: AuthFieldErrors; disabled: boolean }) {
  const described = (name: keyof AuthFieldErrors) => ({ "aria-invalid": !!errors[name], "aria-describedby": errors[name] ? `${name}-error` : undefined });
  return (
    <div className="space-y-6 py-1 md:space-y-8 md:py-2">
      <fieldset disabled={disabled} {...described("ageGroup")}>
        <legend className="mb-4 text-[15px] font-semibold text-foreground">How old are you?</legend>
        <div className="grid grid-cols-2 gap-4">
          {([["13-17", "13 to 17"], ["18+", "18 or older"]] as const).map(([group, label]) => (
            <label key={group} className="flex min-h-14 cursor-pointer items-center justify-center rounded-2xl border-2 border-border bg-surface text-sm font-semibold text-foreground has-checked:border-primary has-checked:bg-surface-hover has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary">
              <input type="radio" name="ageGroup" className="sr-only" checked={value.ageGroup === group} onChange={() => onChange({ ...value, ageGroup: group, guardianConfirmed: false })} />
              {label}
            </label>
          ))}
        </div>
        <FieldError id="ageGroup-error" message={errors.ageGroup} />
      </fieldset>
      <div className="space-y-2">
      {value.ageGroup === "13-17" && <div>
        <label className={row}>
          <input type="checkbox" className={box} checked={value.guardianConfirmed} disabled={disabled} onChange={(event) => onChange({ ...value, guardianConfirmed: event.target.checked })} {...described("guardianConfirmed")} />
          <span>My parent or guardian allows me to use Abii.</span>
        </label>
        <FieldError id="guardianConfirmed-error" message={errors.guardianConfirmed} />
      </div>}
      <div>
        <label className={row}>
          <input type="checkbox" className={box} checked={value.acceptTerms} disabled={disabled} onChange={(event) => onChange({ ...value, acceptTerms: event.target.checked })} {...described("acceptTerms")} />
          <span>I agree to the <Link className={link} href="/terms" target="_blank">Terms</Link> and <Link className={link} href="/privacy" target="_blank">Privacy Policy</Link>.</span>
        </label>
        <FieldError id="acceptTerms-error" message={errors.acceptTerms} />
      </div>
      </div>
    </div>
  );
}
