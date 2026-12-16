import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import HeaderNav from "./HeaderNav";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

const links = [{ label: "Home", href: "/" }, { label: "About Us", href: "/about/" }];

// The menu's state logic; that the links hide on phones and show on desktop is CSS (end-to-end).
function renderOpen() {
  render(<><HeaderNav links={links} /><button type="button">Outside</button></>);
  const button = screen.getByRole("button", { name: "Menu" });
  fireEvent.click(button);
  return button;
}

describe("HeaderNav", () => {
  test("the button opens and closes the menu and reports it", () => {
    const button = renderOpen();
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(button.getAttribute("aria-controls")).toBe("header-links");
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });

  test("Escape closes the open menu and puts focus back on the button", () => {
    const button = renderOpen();
    const link = screen.getByRole("link", { name: "About Us" });
    link.focus();
    fireEvent.keyDown(link, { key: "Escape" });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(button);
  });

  test("Escape does nothing while the menu is closed", () => {
    render(<HeaderNav links={links} />);
    const link = screen.getByRole("link", { name: "Home" });
    link.focus();
    fireEvent.keyDown(link, { key: "Escape" });
    expect(document.activeElement).toBe(link);
    expect(screen.getByRole("button", { name: "Menu" }).getAttribute("aria-expanded")).toBe("false");
  });

  test("a tap outside closes the menu, and a tap inside does not", () => {
    const button = renderOpen();
    fireEvent.pointerDown(screen.getByRole("navigation", { name: "Main" }));
    expect(button.getAttribute("aria-expanded")).toBe("true");
    fireEvent.pointerDown(screen.getByRole("button", { name: "Outside" }));
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });

  test("following a link closes the menu", () => {
    const button = renderOpen();
    document.addEventListener("click", event => event.preventDefault(), { once: true }); // jsdom cannot navigate
    fireEvent.click(screen.getByRole("link", { name: "About Us" }));
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });

  test("tabbing out of the open menu closes it; tabbing within it, or leaving the window, does not", () => {
    const button = renderOpen();
    const home = screen.getByRole("link", { name: "Home" });
    fireEvent.blur(home, { relatedTarget: screen.getByRole("link", { name: "About Us" }) });
    expect(button.getAttribute("aria-expanded")).toBe("true");
    fireEvent.blur(home, { relatedTarget: null }); // focus left the page, e.g. another app
    expect(button.getAttribute("aria-expanded")).toBe("true");
    fireEvent.blur(home, { relatedTarget: screen.getByRole("button", { name: "Outside" }) });
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });
});
