import type { ReactNode } from "react";

type FieldProps = { id: string; label: string; hint?: ReactNode; error?: string };

const control =
  "w-full border bg-white px-3 py-3 text-base hover:border-ink disabled:opacity-60 " +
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
  ...field
}: FieldProps & { value: string; onChange: (value: string) => void; unit?: string }) {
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
      <Messages {...field} />
    </div>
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
        className={`${control} select-arrow appearance-none pr-10`}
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
      <div className="grid gap-3 sm:grid-cols-3">
        {(Object.keys(options) as Value[]).map((option, index) => (
          <label
            key={option}
            className={`flex cursor-pointer gap-3 border p-4 hover:border-ink has-checked:border-ink has-checked:bg-ledger ${
              field.error ? "border-alert" : "border-ink-soft"
            }`}
          >
            <input
              type="radio"
              // The first one takes the field's id, so an error can move focus here.
              id={index === 0 ? field.id : undefined}
              name={field.id}
              className="mt-1 size-4 shrink-0"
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
        className="mt-1 size-4 shrink-0"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {label}
    </label>
  );
}
