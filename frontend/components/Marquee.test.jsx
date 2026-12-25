import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import Marquee from "./Marquee";

describe("Marquee", () => {
  test("the pause button stops and restarts the band and says which it will do", () => {
    const { container } = render(<Marquee label="Partners"><li>One</li></Marquee>);
    fireEvent.click(screen.getByRole("button", { name: "Pause the moving band" }));
    expect(container.firstChild.classList.contains("is-paused")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Play the moving band" }));
    expect(container.firstChild.classList.contains("is-paused")).toBe(false);
  });

  test("screen readers get one labelled copy of the items, not the loop's duplicate", () => {
    render(<Marquee label="Partners"><li>One</li><li>Two</li></Marquee>);
    expect(screen.getByRole("list", { name: "Partners" })).toBeTruthy();
    expect(screen.getAllByRole("listitem").map(item => item.textContent)).toEqual(["One", "Two"]);
  });
});
