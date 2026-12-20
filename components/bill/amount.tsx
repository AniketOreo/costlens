"use client";

import { useEffect, useRef, useState } from "react";
import { useMoney } from "@/components/currency/currency-store";

/** A US dollar amount, shown in the chosen currency, that counts to its new value, so a change is noticed. Screen readers get only the final value. */
export function Amount({ value }: { value: number }) {
  const money = useMoney();
  const [shown, setShown] = useState(value);
  const latest = useRef(value);

  useEffect(() => {
    const from = latest.current;
    if (from === value) return;
    const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 250;
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const progress = Math.min(Math.max((now - start) / duration, 0), 1);
      latest.current = progress === 1 ? value : value + (from - value) * (1 - progress) ** 3;
      setShown(latest.current);
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <>
      <span aria-hidden="true" className="tabular-nums">
        {money(shown)}
      </span>
      <span className="sr-only">{money(value)}</span>
    </>
  );
}
