import { render, screen } from "@testing-library/react";
import { usePathname } from "next/navigation";
import { describe, expect, test, vi } from "vitest";
import NavLinks from "./NavLinks";

vi.mock("next/navigation", () => ({ usePathname: vi.fn() }));

const links = [
  { label: "Home", href: "/" }, { label: "About Us", href: "/about/" },
  { label: "Events", href: "/events/" }, { label: "Contact", href: "/contact/" },
];

// Which links say aria-current="page" at a given path (paths as the static export serves them).
function currentAt(pathname) {
  vi.mocked(usePathname).mockReturnValue(pathname);
  render(<NavLinks links={links} />);
  return screen.getAllByRole("link").filter(link => link.getAttribute("aria-current") === "page").map(link => link.textContent);
}

describe("NavLinks", () => {
  test("Home is current only on the home page", () => {
    expect(currentAt("/")).toEqual(["Home"]);
  });

  test("an exact page is current, and Home is not", () => {
    expect(currentAt("/about/")).toEqual(["About Us"]);
  });

  test("a page under a section marks the section", () => {
    expect(currentAt("/events/2027/")).toEqual(["Events"]);
  });

  test("a page outside the menu marks nothing", () => {
    expect(currentAt("/privacy/")).toEqual([]);
  });
});
