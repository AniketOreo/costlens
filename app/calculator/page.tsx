import type { Metadata } from "next";

export const metadata: Metadata = { title: "Calculator" };

export default function CalculatorPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
      <h1 className="display text-4xl sm:text-5xl">Work out your savings</h1>
      <p className="mt-4 max-w-prose text-lg text-ink-soft">
        The calculator is still being built. The workload form goes here next.
      </p>
    </div>
  );
}
