import { cacheLife } from "next/cache";
import { notFound } from "next/navigation";
import { findReport } from "@/lib/reports/server-read";
import { imageResponse, reportImage, SHARE_IMAGE_SIZE } from "@/lib/reports/share-image";

export const alt = "A CostLens report: what this LLM bill is today and what it could be";
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

async function png(publicId: string) {
  "use cache";
  const found = await findReport(publicId);
  if (!found) {
    cacheLife("minutes");
    return null;
  }
  cacheLife("max");
  return reportImage(found.report);
}

export default async function Image({ params }: { params: Promise<{ publicId: string }> }) {
  const image = await png((await params).publicId);
  if (!image) notFound();
  return imageResponse(image);
}
