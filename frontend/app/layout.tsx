import type { Metadata } from "next";
import { Inter } from "next/font/google";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { getSiteUrl } from "@/lib/content";
import "./globals.css";

// next/font downloads Inter at build time and serves it from our own files, so visitors
// never call Google (docs/design/visual-direction.md §3).
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Pages set their own title; the template adds the gym's name (unique title per page).
// metadataBase turns each page's relative canonical into a full URL. Canonicals are set per
// page, never here: a layout's canonical would be inherited by the 404 page too.
export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    template: "%s — GetStrength Gym",
    default: "GetStrength Gym",
  },
  // Link previews (GS-55). Next fills in each page's own title and description, "./" is the page's
  // own address, and the photo is app/opengraph-image.jpg. A page that sets its own openGraph
  // replaces all of this.
  openGraph: { type: "website", siteName: "GetStrength Gym", locale: "en_NZ", url: "./" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-NZ" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <SiteHeader />
        {/* The skip link's target. Each page renders its own <main> inside. */}
        <div id="content" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </div>
        <SiteFooter />
      </body>
    </html>
  );
}
