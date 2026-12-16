// Checks that every internal link and file in a finished build resolves (GS-57). Run after
// `npm run build`: `npm run check:links`. Optional argument: the build folder (default out/).
// Run with the build's SITE_ENV, so the events checked are the ones the build shows.
// External links (https:, mailto:, tel:) are not fetched; the end-to-end tests check those by href.
import fs from "node:fs";
import path from "node:path";
import { getEvents } from "../lib/content.ts";

const out = process.argv[2] ?? "out";
const problems = [];

const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]);

// A path as CloudFront serves it (ADR-007): /x/ is /x/index.html, anything else is the file itself.
function target(urlPath) {
  const file = decodeURIComponent(urlPath).replace(/^\//, "");
  return file === "" || file.endsWith("/") ? `${file}index.html` : file;
}

if (!fs.existsSync(path.join(out, "index.html"))) {
  problems.push(`no ${out}/index.html: run npm run build first`);
} else {
  const pages = walk(out).filter(file => file.endsWith(".html"));
  for (const page of pages) {
    const html = fs.readFileSync(page, "utf8");
    const name = path.relative(out, page);
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]));
    for (const [, attribute, url] of html.matchAll(/\s(href|src|poster)="([^"]*)"/g)) {
      if (url.startsWith("#")) {
        if (url.length > 1 && !ids.has(decodeURIComponent(url.slice(1)))) problems.push(`${name}: ${url} points at no id on the page`);
        continue;
      }
      if (!url.startsWith("/") || url.startsWith("//")) continue; // external, mailto:, tel:, data:
      const urlPath = url.split(/[?#]/)[0];
      const file = target(urlPath);
      if (!fs.existsSync(path.join(out, file))) {
        problems.push(`${name}: ${attribute}="${url}" has no ${out}/${file}`);
      } else if (attribute === "href" && !urlPath.endsWith("/") && !path.extname(urlPath)) {
        problems.push(`${name}: ${url} needs a trailing slash (ADR-005); without one it is a redirect`);
      }
    }
  }
  // "Add to calendar" links appear only once the calendar runs in a browser, so check the files
  // behind them directly (components/EventsCalendar.tsx links /events/<id>.ics).
  for (const { id } of getEvents().events) {
    if (!fs.existsSync(path.join(out, "events", `${id}.ics`))) problems.push(`event "${id}" has no ${out}/events/${id}.ics`);
  }
  if (problems.length === 0) console.log(`check-links: every internal link and file in ${pages.length} pages under ${out}/ resolves`);
}

if (problems.length > 0) {
  console.error(`check-links: ${problems.length} problem(s) in ${out}/\n- ${problems.join("\n- ")}`);
  process.exitCode = 1;
}
