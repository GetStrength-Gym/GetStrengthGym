// Shared set-up for the end-to-end specs: the content they check against, third parties
// blocked, and a pinned browser clock (ADR-014). Not a spec itself.
import fs from "node:fs";
import { test as base, expect } from "@playwright/test";

const read = name => JSON.parse(fs.readFileSync(new URL(`../content/${name}`, import.meta.url), "utf8"));
export const site = read("site.json");
export const prices = read("prices.json");
// A production build lists the real events, by date and then title, as lib/content.ts does.
export const events = read("events.json").events
  .sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
// The nav's pages plus the two linked only from the footer, as in app/sitemap.ts.
export const pages = [...site.nav.map(link => link.href), "/privacy/", "/terms/"];

// The clock is pinned to the day before the first event, so every event in the file is upcoming
// and the tests do not change as dates pass. With no events, any fixed day will do.
const dayBefore = date => new Date(Date.parse(`${date}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
export const today = events.length ? dayBefore(events[0].start) : "2026-12-16";

export const test = base.extend({
  context: async ({ context, baseURL }, provide) => {
    // Third parties (Debit Success, Google Maps, Instagram) get an empty answer: nothing leaves
    // the machine, and links to them are checked by href.
    const local = new URL(baseURL).host;
    await context.route(url => url.host !== local, route => route.fulfill({ status: 204 }));
    await provide(context);
  },
  page: async ({ page }, provide) => { // "provide" is Playwright's use(); the name keeps React lint quiet
    await page.clock.setFixedTime(new Date(`${today}T12:00:00+13:00`)); // midday in Auckland
    await provide(page);
  },
});
export { expect };

/** Collects console errors, page errors and failed local requests from now on. Blocked
 *  third-party requests are left out: an empty answer to the map's iframe counts as failed. */
export function watchProblems(page, baseURL) {
  const problems = [];
  page.on("console", message => { if (message.type() === "error") problems.push(`console: ${message.text()}`); });
  page.on("pageerror", error => problems.push(`page error: ${error.message}`));
  page.on("requestfailed", request => { if (request.url().startsWith(baseURL)) problems.push(`failed: ${request.url()}`); });
  page.on("response", response => {
    if (response.url().startsWith(baseURL) && response.status() >= 400) problems.push(`${response.status()}: ${response.url()}`);
  });
  return problems;
}
