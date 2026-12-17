import { events, expect, test } from "./fixtures.mjs";

// Runs against the real events file; the clock is pinned before its first event (fixtures.mjs).
const visibleDetails = (page, event) => page.getByRole("article", { name: event.title }).filter({ visible: true });

// With an empty events file there is nothing to choose, so the journeys check what visitors get
// instead of skipping: the empty message, no events to pick and no calendar files.
async function expectNoEvents(page) {
  await page.goto("/events/");
  await expect(page.getByText("Nothing on the calendar yet.")).toBeVisible();
  await expect(page.locator(".events-groups").getByRole("button")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Add to calendar" })).toHaveCount(0);
}

test.describe("events", () => {
  test("a link to an event shows its details, or the empty state when there are none", async ({ page }) => {
    if (events.length === 0) return expectNoEvents(page);
    // The day after the last event ends: every event is past and none is selected by default,
    // so only the address can pick out the event.
    const lastEnd = events.map(event => event.end).sort().at(-1);
    await page.clock.setFixedTime(new Date(Date.parse(`${lastEnd}T12:00:00+13:00`) + 86_400_000));
    await page.goto(`/events/#${events[0].id}`);
    await expect(visibleDetails(page, events[0])).toHaveCount(1);
    await expect(visibleDetails(page, events[0])).toBeVisible();
  });

  test("choosing an event puts it in the address, with its details beside the calendar on desktop and under it on phones", async ({ page, isMobile }) => {
    if (events.length === 0) return expectNoEvents(page);
    const event = events.at(-1);
    await page.goto("/events/");
    const item = page.locator(`[id="${event.id}"]`).getByRole("button").first();
    await item.click();
    await expect(page).toHaveURL(new RegExp(`/events/#${event.id}$`));
    const details = visibleDetails(page, event);
    await expect(details).toHaveCount(1);
    const [itemBox, detailsBox] = [await item.boundingBox(), await details.boundingBox()];
    if (isMobile) expect(detailsBox.y).toBeGreaterThanOrEqual(itemBox.y + itemBox.height - 1); // under the item
    else expect(detailsBox.x).toBeGreaterThanOrEqual(itemBox.x + itemBox.width - 1); // beside the list
  });

  test("phones show the list first and open the month on request; desktop shows both", async ({ page, isMobile }) => {
    await page.goto("/events/");
    const toggle = page.getByRole("button", { name: /month calendar/ });
    const month = page.locator("#events-calendar");
    await expect(page.getByText(/\d+ upcoming events?/)).toBeVisible();
    if (!isMobile) {
      await expect(month).toBeVisible();
      await expect(toggle).toBeHidden();
      return;
    }
    await expect(month).toBeHidden();
    await toggle.tap();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(month).toBeVisible();
  });

  test("Add to calendar returns a calendar file for the event, or there are no calendar links when there are no events", async ({ page }) => {
    if (events.length === 0) return expectNoEvents(page);
    const event = events[0];
    await page.goto(`/events/#${event.id}`);
    const link = visibleDetails(page, event).getByRole("link", { name: "Add to calendar" });
    await expect(link).toHaveAttribute("href", `/events/${event.id}.ics`);
    const file = await page.request.get(`/events/${event.id}.ics`);
    expect(file.status()).toBe(200);
    expect(file.headers()["content-type"]).toContain("text/calendar");
    const ics = await file.text();
    expect(ics).toMatch(/^BEGIN:VCALENDAR\r\n[\s\S]*\r\nEND:VCALENDAR\r\n$/);
    // This event's file, not just any calendar file.
    expect(ics).toContain(`\r\nDTSTART;VALUE=DATE:${event.start.replaceAll("-", "")}\r\n`);
    expect(ics.match(/\r\nSUMMARY:(.*)\r\n/)?.[1].replace(/\\([\\;,])/g, "$1")).toBe(event.title);
  });
});
