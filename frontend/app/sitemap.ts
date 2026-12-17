import type { MetadataRoute } from "next";
import { getSite, getSiteUrl } from "@/lib/content";

export const dynamic = "force-static"; // required by the static export (ADR-005)

// The nav's pages (hrefs already checked to end with "/") plus the two linked only from the footer.
// No lastModified: nothing records when a page last changed (GS-43).
export default function sitemap(): MetadataRoute.Sitemap {
  const origin = getSiteUrl();
  return [...getSite().nav.map(link => link.href), "/privacy/", "/terms/"].map(href => ({ url: origin + href }));
}
