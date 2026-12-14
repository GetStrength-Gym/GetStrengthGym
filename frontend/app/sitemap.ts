import type { MetadataRoute } from "next";
import { getSite, getSiteUrl } from "@/lib/content";

export const dynamic = "force-static"; // required by the static export (ADR-005)

// The nav lists every indexable page, and its hrefs are already checked to end with "/".
// No lastModified: nothing records when a page last changed (GS-43).
export default function sitemap(): MetadataRoute.Sitemap {
  const origin = getSiteUrl();
  return getSite().nav.map(link => ({ url: origin + link.href }));
}
