import type { ReactNode } from "react";
import { Slider } from "@/components/bill/slider";
import { formatCount } from "@/lib/format";
import { parseAmount, parseShare } from "@/lib/workload/draft";

type FieldProps = { id: string; label: string; hint?: ReactNode; error?: string };

const control =
  "w-full border bg-white px-3 py-3 text-base transition-colors hover:border-ink " +
  "aria-invalid:border-alert aria-invalid:outline aria-invalid:outline-alert border-ink-soft";

const describedBy = ({ id, hint, error }: FieldProps) =>
  [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;

function Messages({ id, hint, error }: FieldProps) {
  return (
    <>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-alert">
          {error}
        </p>
      )}
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-ink-soft">
          {hint}
        </p>
      )}
    </>
  );
}

export function NumberField({
  value,
  onChange,
  unit,
  presets,
  children,
  ...field
}: FieldProps & {
  value: string;
  onChange: (value: string) => void;
  unit?: string;
  children?: ReactNode;
  /** Typical sizes, for people who don't know their own. */
  presets?: Record<string, number>;
}) {
  return (
    <div>
      <label htmlFor={field.id} className="mb-1.5 block font-medium">
        {field.label}
      </label>
      <div className="relative">
        <input
          id={field.id}
          className={`${control} tabular-nums ${unit ? "pr-9" : ""}`}
          inputMode="decimal"
          autoComplete="off"
          maxLength={20}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={!!field.error}
          aria-describedby={describedBy(field)}
        />
        {unit && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-ink-soft">
            {unit}
          </span>
        )}
      </div>
      {presets && (
        <div role="group" aria-label={`Typical sizes for ${field.label.toLowerCase()}`} className="mt-2 flex">
          {Object.entries(presets).map(([name, amount]) => (
            <button
              key={name}
              type="button"
              aria-pressed={parseAmount(value) === amount}
              onClick={() => onChange(formatCount(amount))}
              className="relative min-h-11 flex-1 cursor-pointer border border-ink-soft px-1 text-sm tabular-nums transition-colors not-first:-ml-px hover:bg-ledger/60 focus-visible:z-10 active:bg-marker aria-pressed:bg-ink aria-pressed:font-medium aria-pressed:text-white"
            >
              {name}
            </button>
          ))}
        </div>
      )}
      {children}
      <Messages {...field} />
    </div>
  );
}

/** A percentage that can be typed or dragged. */
export function ShareField({
  value,
  onChange,
  ...field
}: FieldProps & { value: string; onChange: (value: string) => void }) {
  const share = parseShare(value);
  const percent = share >= 0 && share <= 1 ? Math.round(share * 100) : 0;
  return (
    <NumberField {...field} unit="%" value={value} onChange={onChange}>
      <Slider
        label={`${field.label}, slider`}
        max={100}
        value={percent}
        valueText={`${percent}%`}
        onChange={(next) => onChange(String(next))}
      />
    </NumberField>
  );
}

export function SelectField({
  value,
  onChange,
  children,
  ...field
}: FieldProps & { value: string; onChange: (value: string) => void; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={field.id} className="mb-1.5 block font-medium">
        {field.label}
      </label>
      <select
        id={field.id}
        className={`${control} select pr-10`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={!!field.error}
        aria-describedby={describedBy(field)}
      >
        {children}
      </select>
      <Messages {...field} />
    </div>
  );
}

export function ChoiceField<Value extends string>({
  value,
  onChange,
  options,
  ...field
}: FieldProps & {
  value: Value | "";
  onChange: (value: Value) => void;
  options: Record<Value, { name: string; meaning: string }>;
}) {
  return (
    <div role="radiogroup" aria-label={field.label} aria-describedby={describedBy(field)}>
      <div className="grid gap-3 @xl:grid-cols-3">
        {(Object.keys(options) as Value[]).map((option, index) => (
          <label
            key={option}
            className={`flex cursor-pointer gap-3 border p-4 transition-colors hover:border-ink active:bg-ledger has-checked:border-ink has-checked:bg-ledger ${
              field.error ? "border-alert" : "border-ink-soft"
            }`}
          >
            <input
              type="radio"
              // The first one takes the field's id, so an error can move focus here.
              id={index === 0 ? field.id : undefined}
              name={field.id}
              className="tick mt-0.5 rounded-full"
              checked={value === option}
              onChange={() => onChange(option)}
            />
            <span>
              <span className="block font-medium">{options[option].name}</span>
              <span className="mt-1 block text-sm text-ink-soft">{options[option].meaning}</span>
            </span>
          </label>
        ))}
      </div>
      <Messages {...field} />
    </div>
  );
}

export function CheckField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer gap-3 py-1.5">
      <input
        type="checkbox"
        className="tick mt-0.5"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {label}
    </label>
  );
}
