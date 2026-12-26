import http from "node:http";
import { expect, site, test } from "./fixtures.mjs";

// Sends the path exactly as given and does not follow redirects. new URL() and Playwright's
// request client would rewrite a path that starts with // or /\ before sending it.
function getRaw(baseURL, path) {
  const { hostname, port } = new URL(baseURL);
  return new Promise((resolve, reject) => {
    http.get({ hostname, port, path }, res => {
      res.resume();
      resolve({ status: res.statusCode, location: res.headers.location });
    }).on("error", reject);
  });
}

test.describe("navigation", () => {
  test("the header links reach every page and mark it current", async ({ page, isMobile }) => {
    test.skip(isMobile, "phones reach the header links through Menu (next test)");
    await page.goto("/");
    const header = page.getByRole("navigation", { name: "Main" });
    for (const { label, href } of site.nav) {
      await header.getByRole("link", { name: label }).click();
      await expect(page).toHaveURL(href);
      // After hydration, so this also proves the browser's pathname matches the trailing-slash hrefs.
      await expect(header.getByRole("link", { name: label })).toHaveAttribute("aria-current", "page");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
  });

  test("the phone Menu opens and closes by its button, Escape, a tap outside and a link", async ({ page, isMobile }) => {
    test.skip(!isMobile, "desktop shows the links in the bar");
    await page.goto("/");
    const menu = page.getByRole("button", { name: "Menu" });
    const about = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: site.nav[1].label });
    await expect(about).toBeHidden();
    await menu.tap();
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    await expect(about).toBeVisible();
    await menu.tap();
    await expect(about).toBeHidden();

    await menu.tap();
    await about.focus(); // focus inside the menu, so Escape has to move it back to the button
    await page.keyboard.press("Escape");
    await expect(about).toBeHidden();
    await expect(menu).toBeFocused();

    await menu.tap();
    await page.getByRole("heading", { level: 1 }).tap({ force: true }); // under the open menu's edge is fine
    await expect(about).toBeHidden();

    await menu.tap();
    await about.tap();
    await expect(page).toHaveURL(site.nav[1].href);
    await expect(menu).toHaveAttribute("aria-expanded", "false");
  });

  test("the skip link moves focus to the content", async ({ page }) => {
    await page.goto("/about/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page.locator("#content")).toBeFocused();
  });

  test("the footer links reach every page", async ({ page }) => {
    for (const { label, href } of site.nav) {
      await page.goto("/");
      await page.getByRole("navigation", { name: "Footer" }).getByRole("link", { name: label }).click();
      await expect(page).toHaveURL(href);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
  });

  test("the footer's legal links reach the privacy policy and the terms", async ({ page }) => {
    for (const [name, href] of [["Privacy policy", "/privacy/"], ["Terms and conditions", "/terms/"]]) {
      await page.goto("/");
      await page.getByRole("contentinfo").getByRole("link", { name }).click();
      await expect(page).toHaveURL(href);
      await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    }
  });

  test("a path starting with extra slashes redirects within the site, not to another host", async ({ baseURL, isMobile }) => {
    test.skip(isMobile, "no browser involved, so one project is enough");
    for (const [path, location] of [
      ["//example.com/x", "/example.com/x/"],
      ["///example.com/x", "/example.com/x/"],
      ["/\\example.com/x", "/example.com/x/"],
      ["//example.com/x?a=1", "/example.com/x/?a=1"],
    ]) {
      expect.soft(await getRaw(baseURL, path), path).toEqual({ status: 301, location });
    }
  });
});
