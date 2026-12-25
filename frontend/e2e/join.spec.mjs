import { expect, pages, prices, site, test } from "./fixtures.mjs";

// The sign-up journey, which REVIEW.md counts as critical.
test.describe("join", () => {
  test("every Join GS Gym link on every page goes to the sign-up form in the same tab", async ({ page }) => {
    for (const path of pages) {
      await page.goto(path);
      const joins = page.getByRole("link", { name: "Join GS Gym" });
      expect(await joins.count(), path).toBeGreaterThan(0);
      for (const join of await joins.all()) {
        await expect(join, path).toHaveAttribute("href", site.joinUrl);
        await expect(join, path).not.toHaveAttribute("target", /.+/);
      }
    }
  });

  test("See memberships lands on the price list with every plan and pass", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "See memberships" }).click();
    await expect(page).toHaveURL(/\/#memberships$/);
    await expect(page.getByRole("heading", { name: "Choose how you train." })).toBeInViewport();
    const list = page.locator("#memberships");
    for (const plan of prices.plans) await expect(list.getByRole("heading", { name: plan.name, exact: true })).toBeVisible();
    for (const pass of ["Casual day pass", "Weekly pass"]) await expect(list.getByRole("heading", { name: pass })).toBeVisible();
  });

  test("Questions first? Contact us reaches the Contact page", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Questions first? Contact us" }).click();
    await expect(page).toHaveURL("/contact/");
    await expect(page.getByRole("heading", { level: 1, name: "Contact" })).toBeVisible();
  });
});
