"use client";

import { CheckIcon } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

// Answer fields shared by the setup questions and the Profile edits (/start and /start?edit=…),
// so a question looks and behaves the same in both places.

/** Big tappable answers. Used for choices: a tap answers. */
export function Options<V extends string>({ value, options, onPick, label }: { value?: V; options: { v: V; title: string; hint?: string }[]; onPick: (v: V) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-col gap-2">
      {options.map((o) => {
        const on = value === o.v;
        return (
          <button
            key={o.v}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onPick(o.v)}
            className={cn(
              "flex min-h-14 items-center gap-3 rounded-2xl border bg-card px-4 py-3 text-left transition-[border-color,background-color,transform] active:scale-[0.99]",
              on ? "border-brand bg-brand/5 ring-1 ring-brand" : "border-border hover:bg-muted/50",
            )}
          >
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[15px] leading-snug font-medium">{o.title}</span>
              {o.hint && <span className="text-[13px] leading-snug text-muted-foreground">{o.hint}</span>}
            </span>
            <span aria-hidden className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors", on ? "border-brand bg-brand text-brand-foreground" : "border-border")}>
              {on && <CheckIcon className="size-3.5" strokeWidth={3} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Two-way switch for yes/no questions. `label` is shown above unless `hideLabel`. */
export function YesNo({ label, value, onPick, yes, no, hideLabel = false }: { label: string; value?: boolean; onPick: (v: boolean) => void; yes: string; no: string; hideLabel?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      {!hideLabel && <p className="text-sm font-medium">{label}</p>}
      <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
        {([true, false] as const).map((v) => (
          <button
            key={String(v)}
            type="button"
            role="radio"
            aria-checked={value === v}
            onClick={() => onPick(v)}
            className={cn("h-11 rounded-xl text-sm font-medium transition-colors", value === v ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}
          >
            {v ? yes : no}
          </button>
        ))}
      </div>
    </div>
  );
}

const field = "h-12 w-full rounded-xl border border-input bg-background px-3 text-base font-normal outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50";

/** A labelled date. Empty means "not set". */
export function DateField({ label, value, onChange, hint, disabled, hideLabel = false }: { label: string; value?: string; onChange: (v: string | undefined) => void; hint?: string; disabled?: boolean; hideLabel?: boolean }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      <span className={cn(hideLabel && "sr-only")}>{label}</span>
      <input className={field} type="date" disabled={disabled} value={value ?? ""} onChange={(e) => onChange(e.target.value || undefined)} />
      {hint && <span className="text-xs font-normal text-muted-foreground">{hint}</span>}
    </label>
  );
}

/** A labelled one-line text answer. */
export function TextField({ label, value, onChange, placeholder, maxLength = 200, hideLabel = false }: { label: string; value?: string; onChange: (v: string | undefined) => void; placeholder?: string; maxLength?: number; hideLabel?: boolean }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      <span className={cn(hideLabel && "sr-only")}>{label}</span>
      <input className={field} maxLength={maxLength} placeholder={placeholder} value={value ?? ""} onChange={(e) => onChange(e.target.value || undefined)} />
    </label>
  );
}

/** A checkbox with its text, 44px tall. */
/** A tick with its label. `large`: a full-width row in a list (bigger text, optional hint line). */
export function CheckRow({ label, checked, onChange, large, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; large?: boolean; hint?: string }) {
  if (large)
    return (
      <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50 active:bg-muted">
        <Checkbox checked={checked} onCheckedChange={(c) => onChange(c === true)} className="size-5" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[15px] leading-snug font-medium">{label}</span>
          {hint && <span className="text-[13px] text-muted-foreground">{hint}</span>}
        </span>
      </label>
    );
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
      <Checkbox checked={checked} onCheckedChange={(c) => onChange(c === true)} />
      {label}
    </label>
  );
}
