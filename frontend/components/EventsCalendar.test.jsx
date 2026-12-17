import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import EventsCalendar from "./EventsCalendar";

// A fixed list around a pinned "today" of Wed 10 March 2027 in Auckland. The real events file
// changes by hand and the sample events have already started to pass (ADR-014).
const event = fields => ({ time: null, address: null, organiser: "Test Club", entriesOpen: null, entriesClose: null, entryUrl: null, note: null, ...fields });
const events = [
  event({ id: "old-social", title: "Old Social", type: "gym", start: "2027-01-15", end: "2027-01-15", venue: "GetStrength Gym" }),
  event({ id: "past-meet", title: "Past Meet", type: "competition", start: "2027-02-20", end: "2027-02-20", venue: "Past Hall" }),
  event({
    id: "club-meet", title: "Club Meet", type: "competition", start: "2027-03-20", end: "2027-03-21", venue: "Test Hall",
    address: "1 Test Street, Auckland", entriesOpen: "2027-03-01", entriesClose: "2027-03-15", entryUrl: "https://entries.example.test/club-meet",
  }),
  event({ id: "technique", title: "Technique Session", type: "gym", start: "2027-03-21", end: "2027-03-21", venue: "GetStrength Gym" }),
  event({ id: "april-open", title: "April Open", type: "competition", start: "2027-04-17", end: "2027-04-17", venue: "Test Hall", entriesOpen: "2027-03-20", entriesClose: "2027-04-01", entryUrl: "https://entries.example.test/april-open" }),
];
const photo = { src: "/images/gym/hero.jpg", alt: "The gym floor" };
const emptyLink = { label: "Instagram", url: "https://instagram.example.test/getstrength" };

function setToday(date) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${date}T00:00:00+13:00`)); // midnight NZDT
}
const calendar = (props = {}) => <EventsCalendar events={events} buildDate="2027-03-01" photo={photo} emptyLink={emptyLink} {...props}><h1>Events</h1></EventsCalendar>;
const nextCard = () => screen.getByRole("button", { name: /Next competition/ });
const details = name => screen.getAllByRole("article", { name }).at(-1); // the side panel is last
const filterButton = name => within(screen.getByRole("group", { name: "Show" })).getByRole("button", { name });
const listItem = name => within(document.querySelector(".events-groups")).getByRole("button", { name: new RegExp(name) });
const listed = () => [...document.querySelectorAll(".events-items .event-title")].map(title => title.textContent);
const monthHeading = () => document.querySelector("#events-calendar h2").textContent;

beforeEach(() => setToday("2027-03-10"));
afterEach(() => vi.restoreAllMocks());

describe("EventsCalendar", () => {
  test("the static HTML counts from the build date, and the browser from today", () => {
    const html = renderToString(calendar()).replaceAll("<!-- -->", ""); // React's text separators
    expect(html).toMatch(/<span class="next-comp-days">19<\/span> days to go/);
    render(calendar());
    expect(nextCard().textContent).toMatch(/10 days to go/);
  });

  test("the filters show one kind of event and say which is on", () => {
    render(calendar());
    expect(listed()).toEqual(["Club Meet", "Technique Session", "April Open"]);
    fireEvent.click(filterButton("Competitions"));
    expect(listed()).toEqual(["Club Meet", "April Open"]);
    expect(filterButton("Competitions").getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(filterButton("At the gym"));
    expect(listed()).toEqual(["Technique Session"]);
    expect(screen.getByText("1 upcoming event").getAttribute("role")).toBe("status");
  });

  test("an empty list says so, with the follow link", () => {
    render(calendar({ events: events.slice(0, 2) }));
    expect(screen.getByText(/Nothing on the calendar yet\./).textContent).toMatch(/Follow us on Instagram for new dates\./);
    fireEvent.click(filterButton("Competitions"));
    expect(screen.getByText(/Nothing of this kind coming up\./)).toBeTruthy();
  });

  test("choosing an event puts it in the address and shows its details", () => {
    render(calendar());
    expect(details("Club Meet")).toBeTruthy(); // the next event, until one is chosen
    fireEvent.click(listItem("Technique Session"));
    expect(location.hash).toBe("#technique");
    const panel = details("Technique Session");
    expect(within(panel).getByText("Sun 21 March 2027")).toBeTruthy();
    expect(within(panel).getByRole("link", { name: "Add to calendar" }).getAttribute("href")).toBe("/events/technique.ics");
  });

  test("a link to an event selects it, and a mangled link selects nothing without crashing", () => {
    history.replaceState(null, "", "/events/#april-open");
    const { unmount } = render(calendar());
    expect(details("April Open")).toBeTruthy();
    expect(monthHeading()).toBe("April 2027");
    unmount();
    history.replaceState(null, "", "/events/#%E0%A4%A");
    render(calendar());
    expect(details("Club Meet")).toBeTruthy();
  });

  test("the month moves back, forward and to today", () => {
    render(calendar());
    expect(monthHeading()).toBe("March 2027");
    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(monthHeading()).toBe("April 2027");
    fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
    fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
    expect(monthHeading()).toBe("February 2027");
    fireEvent.click(screen.getByRole("button", { name: "Today" }));
    expect(monthHeading()).toBe("March 2027");
  });

  test("past events are counted and stay closed until asked for", () => {
    render(calendar());
    const toggle = screen.getByRole("button", { name: /Past events \(2\)/ });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("button", { name: /Past Meet/ })).toBeNull();
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(within(document.getElementById("events-past-list")).getAllByRole("button").map(b => b.textContent))
      .toEqual(["Past Meet20 Feb 2027", "Old Social15 Jan 2027"]);
  });

  test("picking a past day in the calendar reopens a closed past list, where its details sit on phones", () => {
    render(calendar());
    const toggle = screen.getByRole("button", { name: /Past events/ });
    fireEvent.click(toggle);
    fireEvent.click(toggle); // opened and closed again by the visitor
    fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
    fireEvent.click(screen.getByRole("button", { name: "20 Past Meet, Sat 20 February 2027" }));
    expect(screen.getByRole("button", { name: /Past events/ }).getAttribute("aria-expanded")).toBe("true");
    expect(location.hash).toBe("#past-meet");
  });

  test("a link to a past event opens the past list by itself and shows it", () => {
    history.replaceState(null, "", "/events/#past-meet");
    render(calendar());
    expect(screen.getByRole("button", { name: /Past events/ }).getAttribute("aria-expanded")).toBe("true");
    expect(details("Past Meet")).toBeTruthy();
  });

  // What axe's label-content-name-mismatch checks (ADR-014 Q10), here on a day with two events.
  test("a day's name starts with the words the day shows", () => {
    render(calendar());
    const words = text => text.replace(/[^\p{L}\p{N}]+/gu, " ").trim().toLowerCase();
    const days = screen.getAllByRole("button").filter(button => button.classList.contains("calendar-day"));
    expect(days.map(day => words(day.textContent))).toContain("21 day 2 club meet technique session");
    for (const day of days) {
      const shown = words(day.textContent);
      expect(words(day.getAttribute("aria-label")).slice(0, shown.length)).toBe(shown);
    }
  });

  test("picking a day lists its events, with later days of an event marked", () => {
    render(calendar());
    fireEvent.click(screen.getByRole("button", { name: "21 Day 2 · Club Meet, Technique Session, Sun 21 March 2027" }));
    const day = screen.getByRole("heading", { name: "Events on Sun 21 March 2027" }).parentElement;
    expect(within(day).getAllByRole("button").map(b => b.textContent)).toEqual(["Day 2 · Club Meet", "Technique Session"]);
    fireEvent.click(within(day).getByRole("button", { name: "Technique Session" }));
    expect(location.hash).toBe("#technique");
  });

  test.each([
    ["2027-03-10", /10 days to go/],
    ["2027-03-19", /1 day to go/],
    ["2027-03-20", /Today/],
  ])("on %s the next-competition card reads %s", (date, text) => {
    setToday(date);
    render(calendar());
    expect(nextCard().textContent).toMatch(text);
    expect(nextCard().textContent).toMatch(/Club Meet/);
  });

  test("picking the next-competition card clears a filter that hides it", () => {
    render(calendar());
    fireEvent.click(filterButton("At the gym"));
    fireEvent.click(nextCard());
    expect(filterButton("All").getAttribute("aria-pressed")).toBe("true");
    expect(location.hash).toBe("#club-meet");
    expect(details("Club Meet")).toBeTruthy();
  });

  test("copying a link says so, or shows the link when the clipboard is unavailable", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(calendar());
    const panel = details("Club Meet");
    await act(async () => fireEvent.click(within(panel).getByRole("button", { name: "Copy event link" })));
    expect(writeText).toHaveBeenCalledWith(`${location.origin}/#club-meet`);
    expect(within(panel).getByRole("status").textContent).toBe("Link copied.");

    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    await act(async () => fireEvent.click(within(panel).getByRole("button", { name: "Copy event link" })));
    expect(within(panel).getByRole("status").textContent).toBe(`${location.origin}/#club-meet`);
    delete navigator.clipboard;
  });

  test("the entry button shows only while entries are open, with today on the entry window", () => {
    render(calendar());
    const open = details("Club Meet");
    expect(within(open).getByRole("link", { name: "Enter on the organiser's site" }).getAttribute("href")).toBe("https://entries.example.test/club-meet");
    expect(within(open).getByText("Today")).toBeTruthy();
    fireEvent.click(listItem("April Open"));
    const soon = details("April Open");
    expect(within(soon).queryByRole("link", { name: /Enter on/ })).toBeNull();
    expect(within(soon).getByText("Entry window")).toBeTruthy();
    expect(within(soon).queryByText("Today")).toBeNull();
  });
});
