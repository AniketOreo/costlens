import type { CSSProperties } from "react";

/** A native range input, so touch, mouse and arrow keys all work. */
export function Slider({
  label,
  value,
  max,
  step = 1,
  valueText,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  step?: number;
  valueText: string;
  onChange: (value: number) => void;
}) {
  return (
    <input
      type="range"
      className="slider"
      aria-label={label}
      aria-valuetext={valueText}
      min={0}
      max={max}
      step={step}
      value={value}
      style={{ "--filled": `${(value / max) * 100}%` } as CSSProperties}
      onChange={(event) => onChange(Number(event.target.value))}
    />
  );
}
