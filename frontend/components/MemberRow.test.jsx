import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import MemberRow from "./MemberRow";

// Five cards; the current one is the dot marked aria-current.
function renderRow() {
  render(<MemberRow>{[1, 2, 3, 4, 5].map(n => <li key={n}>Card {n}</li>)}</MemberRow>);
}
const current = () => screen.getByRole("button", { name: /^Show testimonial/, current: true }).getAttribute("aria-label").at(-1);
const list = () => screen.getByRole("list", { name: "Lifter testimonials" });
const swipe = (from, to) => {
  fireEvent.touchStart(list(), { touches: [{ clientX: from }] });
  fireEvent.touchEnd(list(), { changedTouches: [{ clientX: to }] });
};

describe("MemberRow", () => {
  test("the arrows move one card each way and wrap round the ends", () => {
    renderRow();
    expect(current()).toBe("1");
    fireEvent.click(screen.getByRole("button", { name: "Previous testimonial" }));
    expect(current()).toBe("5");
    fireEvent.click(screen.getByRole("button", { name: "Next testimonial" }));
    fireEvent.click(screen.getByRole("button", { name: "Next testimonial" }));
    expect(current()).toBe("2");
  });

  test("the arrow keys move the cards while the row has focus", () => {
    renderRow();
    fireEvent.keyDown(list(), { key: "ArrowRight" });
    fireEvent.keyDown(list(), { key: "ArrowRight" });
    fireEvent.keyDown(list(), { key: "ArrowLeft" });
    expect(current()).toBe("2");
    fireEvent.keyDown(list(), { key: "Enter" });
    expect(current()).toBe("2");
  });

  test("a dot or a side card jumps to that card", () => {
    renderRow();
    fireEvent.click(screen.getByRole("button", { name: "Show testimonial 4" }));
    expect(current()).toBe("4");
    fireEvent.click(screen.getByText("Card 5"));
    expect(current()).toBe("5");
    expect(screen.getByText("Card 5").classList.contains("is-current")).toBe(true);
  });

  test("pause stops the cycle, and play moves one card straight away", () => {
    renderRow();
    fireEvent.click(screen.getByRole("button", { name: "Pause testimonials" }));
    expect(current()).toBe("1");
    fireEvent.click(screen.getByRole("button", { name: "Play testimonials" }));
    expect(current()).toBe("2");
    expect(screen.getByRole("button", { name: "Pause testimonials" })).toBeTruthy();
  });

  test("a swipe over 40 px moves a card and stops the cycle; a shorter one does nothing", () => {
    renderRow();
    swipe(200, 170);
    expect(current()).toBe("1");
    swipe(200, 100);
    expect(current()).toBe("2");
    swipe(100, 200);
    expect(current()).toBe("1");
    expect(screen.getByRole("button", { name: "Play testimonials" })).toBeTruthy();
  });

  test("the current dot's bar filling moves the cycle on", () => {
    const { container } = render(<MemberRow>{[1, 2, 3].map(n => <li key={n}>Card {n}</li>)}</MemberRow>);
    for (const expected of ["2", "3", "1"]) {
      fireEvent.animationEnd(container.querySelector(".member-dot-fill"));
      expect(current()).toBe(expected);
    }
  });
});
