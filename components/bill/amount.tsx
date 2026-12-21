"use client";

import { useEffect, useRef, useState } from "react";
import { useMoney } from "@/components/currency/currency-store";

/**
 * A US dollar amount, shown in the chosen currency, that counts to its new value, so a change is noticed.
 * With `from`, it also counts up when it first appears, over `entrance` milliseconds. Screen readers get only the final value.
 */
export function Amount({ value, from, entrance = 900 }: { value: number; from?: number; entrance?: number }) {
  const money = useMoney();
  const [shown, setShown] = useState(from ?? value);
  const latest = useRef(from ?? value);
  // Only a first count from `from` takes the long entrance. Every later change is quick.
  const entered = useRef(from === undefined);

  useEffect(() => {
    const from = latest.current;
    if (from === value) return;
    const length = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : entered.current ? 250 : entrance;
    entered.current = true;
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const progress = Math.min(Math.max((now - start) / length, 0), 1);
      latest.current = progress === 1 ? value : value + (from - value) * (1 - progress) ** 3;
      setShown(latest.current);
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value, entrance]);

  return (
    <>
      <span aria-hidden="true" className="tabular-nums">
        {money(shown)}
      </span>
      <span className="sr-only">{money(value)}</span>
    </>
  );
}
