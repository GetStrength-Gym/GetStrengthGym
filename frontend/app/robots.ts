import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/content";

// Static export needs this, or the build fails (ADR-005). Preview stays out of search through
// its CloudFront noindex header, not a Disallow: a Disallow would hide that header (GS-43).
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  };
}
