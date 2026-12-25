// Checks a finished build's robots.txt, sitemap, canonical URLs and link preview tags against SITE_URL (GS-43, GS-55).
// Run after `npm run build`, with the same SITE_URL and SITE_ENV: `npm run check:seo`.
// Optional argument: the build folder (default out/). Exits 1 and lists every problem found.
import fs from "node:fs";
import path from "node:path";
import { getSiteUrl, isPreviewBuild } from "../lib/content.ts";

const out = process.argv[2] ?? "out";
const problems = [];
const read = file => fs.readFileSync(path.join(out, file), "utf8");
const exists = file => fs.existsSync(path.join(out, file));

let origin;
try {
  origin = getSiteUrl();
} catch (error) {
  problems.push(error.message);
}
if (!exists("index.html")) problems.push(`no ${out}/index.html: run npm run build first`);

if (problems.length === 0) {
  // Built pages: index.html and */index.html. The 404 pages are noindex and stay out of search.
  const pages = ["/", ...fs.readdirSync(out, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !["404", "_not-found"].includes(entry.name))
    .filter(entry => exists(`${entry.name}/index.html`))
    .map(entry => `/${entry.name}/`)];
  const urls = [];

  if (!exists("robots.txt")) problems.push("robots.txt is missing");
  else if (!read("robots.txt").includes(`Sitemap: ${origin}/sitemap.xml`)) {
    problems.push(`robots.txt has no "Sitemap: ${origin}/sitemap.xml" line`);
  }

  if (!exists("sitemap.xml")) problems.push("sitemap.xml is missing");
  else {
    const locs = [...read("sitemap.xml").matchAll(/<loc>([^<]*)<\/loc>/g)].map(match => match[1]);
    urls.push(...locs);
    for (const loc of locs) {
      if (!loc.startsWith(`${origin}/`)) problems.push(`sitemap.xml: ${loc} is not on ${origin}`);
      if (!loc.endsWith("/")) problems.push(`sitemap.xml: ${loc} does not end with /`);
    }
    const expected = pages.map(page => origin + page);
    for (const url of expected) if (!locs.includes(url)) problems.push(`sitemap.xml is missing ${url}`);
    for (const loc of locs) if (!expected.includes(loc)) problems.push(`sitemap.xml lists ${loc}, which is not a built page`);
  }

  for (const page of pages) {
    const file = page === "/" ? "index.html" : `${page.slice(1)}index.html`;
    const html = read(file);
    // Link previews (GS-55). A page that sets its own openGraph drops the layout's, so check each one.
    const tag = name => html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]+)"`))?.[1];
    for (const name of ["og:title", "og:description", "twitter:card"]) {
      if (!tag(name)) problems.push(`${file}: no ${name} tag`);
    }
    if (tag("og:url") !== origin + page) problems.push(`${file}: og:url is ${tag("og:url")}, expected ${origin + page}`);
    const image = tag("og:image");
    if (!image?.startsWith(`${origin}/`)) problems.push(`${file}: og:image is ${image}, expected a file on ${origin}`);
    else if (!exists(new URL(image).pathname.slice(1))) problems.push(`${file}: og:image ${image} is not in the build`);
    const canonicals = [...html.matchAll(/<link[^>]*rel="canonical"[^>]*>/g)]
      .map(match => match[0].match(/href="([^"]*)"/)?.[1]);
    urls.push(...canonicals);
    if (canonicals.length !== 1) problems.push(`${file}: ${canonicals.length} canonical links, expected 1`);
    else if (canonicals[0] !== origin + page) {
      problems.push(`${file}: canonical is ${canonicals[0]}, expected ${origin + page}`);
    }
    if (/noindex/i.test(html)) problems.push(`${file}: contains noindex`);
  }

  if (!isPreviewBuild()) {
    for (const url of urls) if (url?.includes("preview.")) problems.push(`production build points at ${url}`);
  }
}

if (problems.length > 0) {
  console.error(`check-seo: ${problems.length} problem(s) in ${out}/\n- ${problems.join("\n- ")}`);
  process.exitCode = 1;
} else {
  console.log(`check-seo: robots.txt, sitemap.xml, canonicals and link previews in ${out}/ all match ${origin}`);
}
