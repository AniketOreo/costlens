import { cacheLife } from "next/cache";
import { imageResponse, SHARE_IMAGE_SIZE, siteImage } from "@/lib/reports/share-image";

export const alt = "CostLens: see what your LLM bill should be";
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

async function png() {
  "use cache";
  cacheLife("max");
  return siteImage();
}

export default async function Image() {
  return imageResponse(await png());
}
