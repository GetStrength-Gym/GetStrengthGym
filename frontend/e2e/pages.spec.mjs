import { createRequire } from "node:module";
import { expect, pages, test, watchProblems } from "./fixtures.mjs";

const axePath = createRequire(import.meta.url).resolve("axe-core/axe.min.js");

test.describe("pages", () => {
  test("each page loads with no console errors or failed requests, and one visible H1", async ({ page, baseURL }) => {
    // The hero video (5.6 MB) gets an empty answer, so "networkidle" doesn't wait for it to
    // stream; check:links already proves the file is in the build.
    await page.route("**/videos/*.mp4", route => route.fulfill({ status: 200, contentType: "video/mp4", body: "" }));
    const problems = watchProblems(page, baseURL);
    for (const path of pages) {
      await page.goto(path, { waitUntil: "networkidle" });
      await expect(page.getByRole("heading", { level: 1 }), path).toHaveCount(1);
      await expect(page.getByRole("heading", { level: 1 }), path).toBeVisible();
    }
    expect(problems).toEqual([]);
  });

  test("no page scrolls sideways at the design's phone widths or on desktop", async ({ page, isMobile }) => {
    for (const width of isMobile ? [320, 375, 390, 430] : [1280]) {
      await page.setViewportSize({ width, height: 800 });
      for (const path of pages) {
        await page.goto(path);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect.soft(overflow, `${path} at ${width}px is ${overflow}px too wide`).toBeLessThanOrEqual(0);
      }
    }
  });

  test("axe finds no WCAG 2 A or AA violation and no heading-order problem", async ({ page }) => {
    // Under reduced motion, so text that is still rising in (opacity below 1) is not misread
    // as low contrast; the colours are the same either way.
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const path of pages) {
      await page.goto(path, { waitUntil: "networkidle" });
      await page.addScriptTag({ path: axePath });
      const violations = await page.evaluate(async () => {
        const wcag = await window.axe.run(document, {
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
          rules: { "label-content-name-mismatch": { enabled: false } }, // run below, without the calendar days
        });
        // Known exception, open as ADR-014 Q10 for Johnson to decide (keep it, or change the labels):
        // a calendar day reads "28" and the event title, and its name is "Sat 28 November 2026:
        // <title>". The visible words are in the name, in order, but axe wants them as one string.
        // The rule still runs on everything else.
        const label = await window.axe.run({ exclude: [".calendar-day"] }, { runOnly: { type: "rule", values: ["label-content-name-mismatch"] } });
        const order = await window.axe.run(document, { runOnly: { type: "rule", values: ["heading-order"] } });
        return [...wcag.violations, ...label.violations, ...order.violations].map(v => `${v.id} (${v.nodes.length}): ${v.help} at ${v.nodes[0].target}`);
      });
      expect.soft(violations, path).toEqual([]);
    }
  });

  test("on a phone, Home shows the heading and Join first, fetches no video until Play, and has 44 px targets", async ({ page, isMobile }) => {
    test.skip(!isMobile, "phone layout");
    const videos = [];
    page.on("request", request => { if (/\.(mp4|webm)$/.test(new URL(request.url()).pathname)) videos.push(request.url()); });
    await page.goto("/", { waitUntil: "networkidle" });
    const hero = page.getByRole("region", { name: "Build strength. Find your community." });
    await expect(hero.getByRole("heading", { level: 1 })).toBeInViewport();
    await expect(hero.getByRole("link", { name: "Join GS Gym" })).toBeInViewport();
    expect(videos).toEqual([]);
    for (const target of [page.getByRole("button", { name: "Menu" }), page.locator("header").getByRole("link", { name: "Join GS Gym" })]) {
      expect((await target.boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
    const video = page.waitForRequest(request => /\.(mp4|webm)$/.test(new URL(request.url()).pathname));
    await page.getByRole("button", { name: "Play gym video" }).tap();
    await video;
  });

  test("under reduced motion the hero video and the moving band stay still", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("video.hero-video")).not.toHaveAttribute("src", /.+/);
    const band = page.getByRole("list", { name: "Partners" });
    await expect(band).toHaveCSS("animation-name", "none");
    await expect(page.getByRole("button", { name: "Pause the moving band" })).toBeHidden();
  });

  test("an unknown path gets the 404 page with status 404, and a path without a slash redirects", async ({ page }) => {
    const missing = await page.goto("/no-such-page/");
    expect(missing.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    const redirect = await page.request.get("/about", { maxRedirects: 0 });
    expect(redirect.status()).toBe(301);
    expect(redirect.headers().location).toBe("/about/");
    // The query string survives the redirect whole, as on the live site: a value may contain "=",
    // names may repeat, and a name like __proto__ is just a name.
    const query = "?a=b=c&x=1&x=2&__proto__=p&__proto__=q";
    const kept = await page.request.get(`/about${query}`, { maxRedirects: 0 });
    expect(kept.headers().location).toBe(`/about/${query}`);
    const after = await page.request.get("/contact?y=1", { maxRedirects: 0 });
    expect(after.headers().location).toBe("/contact/?y=1");
  });
});
