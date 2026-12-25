import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import Home from "../app/page";
import Contact from "../app/contact/page";
import Privacy from "../app/privacy/page";
import Terms from "../app/terms/page";
import Coaches from "./Coaches";
import GymMap from "./GymMap";
import InstagramButton from "./InstagramButton";
import Placeholder from "./Placeholder";
import PriceList from "./PriceList";
import SiteFooter from "./SiteFooter";
import SocialIcon from "./SocialIcon";

// Server components read content themselves. They get the real loader, with the fields a test
// sets laid over the real site.json, and SITE_ENV per test (vitest.config.mjs unstubs it).
const content = vi.hoisted(() => ({ site: {}, prices: null }));
vi.mock("@/lib/content", async importOriginal => {
  const real = await importOriginal();
  return { ...real, getSite: () => ({ ...real.getSite(), ...content.site }), getPrices: () => content.prices ?? real.getPrices() };
});
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

const production = () => vi.stubEnv("SITE_ENV", "production");
const unconfirmed = { phone: null, email: null, memberAccessHours: null, staffedHours: null, privacyPolicyUrl: null };
const confirmed = { phone: "09 123 4567", email: "info@example.test", memberAccessHours: "5am to 10pm", staffedHours: "By appointment" };
const prices = {
  currency: "NZD", confirmedWithClient: null, sample: true,
  plans: [{ id: "a", name: "Plan A", price: 30, period: "week", details: ["No contract"] }, { id: "b", name: "Plan B", price: null, period: null, details: [] }],
  dayPass: { price: 20, howToBuy: "Pay at the front desk." }, weeklyPass: { price: null, howToBuy: null },
};
const coach = n => ({ name: `Coach ${n}`, bio: `Bio ${n}`, photo: { src: `/images/gym/coach-${n}.jpg`, alt: `Coach ${n} lifting` } });

afterEach(() => {
  content.site = {};
  content.prices = null;
});

describe("PriceList", () => {
  test("sample prices carry the preview label; confirmed ones do not", () => {
    content.prices = prices;
    const { unmount } = render(<PriceList />);
    expect(screen.getByText(/Unconfirmed prices and terms — preview only/)).toBeTruthy();
    unmount();
    content.prices = { ...prices, sample: false, confirmedWithClient: "2026-12-14" };
    render(<PriceList />);
    expect(screen.queryByText(/preview only/)).toBeNull();
  });

  test("an unset price asks visitors to get in touch, and a pass says how to buy it", () => {
    content.prices = prices;
    render(<PriceList />);
    const planB = screen.getByRole("heading", { name: "Plan B" }).parentElement;
    expect(within(planB).getByText("Contact us for pricing")).toBeTruthy();
    expect(screen.getByText("Pay at the front desk.")).toBeTruthy();
    expect(screen.getByText("Ask the gym how to buy a weekly pass.")).toBeTruthy();
  });
});

describe("SiteFooter", () => {
  test("a preview labels unconfirmed hours and the privacy policy; production leaves them out", () => {
    content.site = unconfirmed;
    const { unmount } = render(<SiteFooter />);
    expect(screen.getByText("Member access: [confirm]")).toBeTruthy();
    expect(screen.getByText(/Privacy policy — awaiting confirmation/)).toBeTruthy();
    unmount();
    production();
    render(<SiteFooter />);
    expect(screen.queryByText(/\[confirm\]|awaiting confirmation/)).toBeNull();
    expect(screen.queryByRole("heading", { name: "Access & viewing" })).toBeNull();
  });

  test("production shows only the hours that are confirmed", () => {
    content.site = { ...unconfirmed, staffedHours: "By appointment" };
    production();
    render(<SiteFooter />);
    expect(screen.getByText("Viewings: By appointment")).toBeTruthy();
    expect(screen.queryByText(/Member access/)).toBeNull();
  });

  test("the phone and email are tel: and mailto: links", () => {
    content.site = confirmed;
    render(<SiteFooter />);
    expect(screen.getByRole("link", { name: "09 123 4567" }).getAttribute("href")).toBe("tel:+6491234567");
    expect(screen.getByRole("link", { name: "info@example.test" }).getAttribute("href")).toBe("mailto:info@example.test");
  });
});

describe("Contact page", () => {
  test("a preview labels unconfirmed details; production leaves them out", () => {
    content.site = unconfirmed;
    const { unmount } = render(<Contact />);
    expect(screen.getAllByText("Awaiting confirmation")).toHaveLength(2); // phone and email
    expect(screen.getByText("Member access: awaiting confirmation")).toBeTruthy();
    unmount();
    production();
    render(<Contact />);
    expect(screen.queryByText(/awaiting confirmation/i)).toBeNull();
    expect(screen.queryByText("Call the gym")).toBeNull();
  });

  test("confirmed details are tel: and mailto: links, with a Call button", () => {
    content.site = confirmed;
    render(<Contact />);
    expect(screen.getByRole("link", { name: "09 123 4567" }).getAttribute("href")).toBe("tel:+6491234567");
    expect(screen.getByRole("link", { name: "info@example.test" }).getAttribute("href")).toBe("mailto:info@example.test");
    expect(screen.getByRole("link", { name: "Call the gym" }).getAttribute("href")).toBe("tel:+6491234567");
  });
});

// The gym takes enquiries through Instagram, not a form (GS-39).
describe("InstagramButton", () => {
  const facebook = { label: "Facebook", service: "Facebook", url: "https://example.test/facebook" };
  const instagram = { label: "Instagram", service: "Instagram", url: "https://example.test/instagram" };

  test("goes to the gym's Instagram, whatever else is listed", () => {
    content.site = { outboundLinks: [facebook, instagram] };
    render(<InstagramButton className="gs-button-primary" />);
    expect(screen.getByRole("link", { name: "Message us on Instagram" }).getAttribute("href")).toBe(instagram.url);
  });

  test("is left out when site.json has no Instagram address", () => {
    content.site = { outboundLinks: [facebook] };
    expect(render(<InstagramButton className="gs-button-primary" />).container.innerHTML).toBe("");
  });
});

describe("Privacy and Terms pages", () => {
  test.each([["Privacy policy", Privacy], ["Terms and conditions", Terms]])("%s is one H1 over the gym's wording, shown as HTML", (title, Page) => {
    const { container } = render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map(heading => heading.textContent)).toEqual([title]);
    expect(container.querySelectorAll(".legal h2").length).toBeGreaterThan(0);
    expect(container.querySelectorAll('.legal a[href^="mailto:"]').length).toBeGreaterThan(0);
  });
});

describe("Home page and Placeholder", () => {
  test("the testimonials show only in a preview", () => {
    const { unmount } = render(<Home />);
    expect(screen.getByRole("heading", { name: "What our lifters say" })).toBeTruthy();
    unmount();
    production();
    render(<Home />);
    expect(screen.queryByRole("heading", { name: "What our lifters say" })).toBeNull();
  });

  test("Placeholder shows its label in a preview and renders nothing in production", () => {
    const { container, unmount } = render(<Placeholder label="Coach photo" detail="To be supplied" />);
    expect(container.textContent).toBe("Coach photoTo be supplied");
    unmount();
    production();
    expect(render(<Placeholder label="Coach photo" />).container.innerHTML).toBe("");
  });
});

describe("Coaches, SocialIcon and GymMap", () => {
  test("the coaches' heading counts them, rows alternate sides, and the actions follow the last", () => {
    content.site = { coaches: [coach(1)] };
    const { unmount } = render(<Coaches actions={<a href="/contact/">Enquire</a>} />);
    expect(screen.getByText("Meet your coach")).toBeTruthy();
    unmount();
    content.site = { coaches: [coach(1), coach(2), coach(3)] };
    render(<Coaches actions={<a href="/contact/">Enquire</a>} />);
    expect(screen.getByText("Meet your coaches")).toBeTruthy();
    const rows = screen.getAllByRole("article");
    expect(rows.map(row => row.classList.contains("is-flipped"))).toEqual([false, true, false]);
    expect(within(rows[2]).getByRole("link", { name: "Enquire" })).toBeTruthy();
    expect(screen.getAllByRole("link", { name: "Enquire" })).toHaveLength(1);
  });

  test("a service without a logo shows its name, and the map has a title", () => {
    expect(render(<SocialIcon service="Facebook" />).container.textContent).toBe("Facebook");
    expect(render(<SocialIcon service="Instagram" />).container.querySelector("svg")).toBeTruthy();
    render(<GymMap name="GetStrength Gym" address={{ street: "1 Test Street", locality: "Auckland" }} />);
    expect(screen.getByTitle("Map showing GetStrength Gym, 1 Test Street").tagName).toBe("IFRAME");
  });
});
