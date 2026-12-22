import Link from "next/link";

export default function ReportNotFound() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
      <h1 className="display text-4xl sm:text-5xl">We can’t find that report</h1>
      <p className="mt-4 max-w-prose text-lg">
        Check that the whole link was copied. If it was, the report may have been deleted.
      </p>
      <Link href="/calculator" className="mt-8 inline-block bg-ink px-6 py-4 text-lg font-semibold text-white transition-colors hover:bg-ink/90 active:bg-ink-soft">
        Start a new report
      </Link>
    </div>
  );
}
