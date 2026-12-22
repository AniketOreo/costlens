import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Results } from "@/components/results/results";
import { findReport } from "@/lib/reports/server-read";
import { EXAMPLE_REPORT_ID } from "@/lib/reports/shared-report";
import { headline } from "@/lib/reports/view";

/**
 * The first visit to a new report waits for the finished page, which is then
 * stored. That gives a missing report a real 404, and link previews their tags.
 */
export const ensureStatic = "navigation";
export const instant = false;

export const generateStaticParams = () => [{ publicId: EXAMPLE_REPORT_ID }];

export async function generateMetadata({ params }: PageProps<"/report/[publicId]">): Promise<Metadata> {
  const { publicId } = await params;
  const found = await findReport(publicId);
  if (!found) return { title: "Report not found" };
  const title = headline(found.report);
  const description = "See which changes were suggested, what each one saves, and the published prices behind them.";
  return {
    title,
    description,
    // Links are meant to be shared, not discovered (decisions.md, D26).
    robots: { index: false, follow: false },
    openGraph: { type: "article", siteName: "CostLens", title, description, url: `/report/${publicId}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ReportPage({ params }: PageProps<"/report/[publicId]">) {
  const { publicId } = await params;
  const found = await findReport(publicId);
  if (!found) notFound();
  const { report, catalog, ...shared } = found;
  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 sm:px-8">
      <Results report={report} catalog={catalog} shared={shared} />
    </div>
  );
}
