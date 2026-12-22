"use client";

export default function ReportError({ retry }: { error: Error; retry: () => void }) {
  return (
    <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
      <h1 className="display text-4xl sm:text-5xl">We can’t open this report right now</h1>
      <p className="mt-4 max-w-prose text-lg">The report is still saved, but we couldn’t reach it. Try again in a minute.</p>
      <button
        type="button"
        onClick={retry}
        className="mt-8 cursor-pointer bg-ink px-6 py-4 text-lg font-semibold text-white transition-colors hover:bg-ink/90 active:bg-ink-soft"
      >
        Try again
      </button>
    </div>
  );
}
