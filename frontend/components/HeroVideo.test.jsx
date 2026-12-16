import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { matchMedia } from "../test/jsdom-gaps.mjs";
import HeroVideo from "./HeroVideo";

const desktop = "(min-width: 960px)";
const reducedMotion = "(prefers-reduced-motion: reduce)";

function renderVideo() {
  const { container } = render(<HeroVideo video="/videos/gym.mp4" poster="/videos/gym.jpg" />);
  return container.querySelector("video");
}

afterEach(() => {
  delete navigator.connection;
  vi.restoreAllMocks();
});

describe("HeroVideo", () => {
  test("a phone gets the poster and no video file until Play is pressed", () => {
    const video = renderVideo();
    expect(video.getAttribute("src")).toBeNull();
    expect(video.getAttribute("poster")).toBe("/videos/gym.jpg");
    fireEvent.click(screen.getByRole("button", { name: "Play gym video" }));
    expect(video.getAttribute("src")).toBe("/videos/gym.mp4");
  });

  test.each([
    ["reduced motion", () => matchMedia(desktop, reducedMotion)],
    ["data saver", () => { matchMedia(desktop); Object.defineProperty(navigator, "connection", { value: { saveData: true }, configurable: true }); }],
  ])("a desktop with %s gets no video file until Play is pressed", (_, setUp) => {
    setUp();
    const video = renderVideo();
    expect(video.getAttribute("src")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Play gym video" }));
    expect(video.getAttribute("src")).toBe("/videos/gym.mp4");
  });

  test("a desktop gets the video straight away, and the button follows play and pause", () => {
    matchMedia(desktop);
    // jsdom has no media playback; stub the two calls the button makes.
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const video = renderVideo();
    expect(video.getAttribute("src")).toBe("/videos/gym.mp4");
    fireEvent.click(screen.getByRole("button", { name: "Play gym video" }));
    expect(play).toHaveBeenCalledOnce();
    fireEvent.play(video);
    Object.defineProperty(video, "paused", { value: false, configurable: true });
    fireEvent.click(screen.getByRole("button", { name: "Pause video" }));
    expect(pause).toHaveBeenCalledOnce();
    fireEvent.pause(video);
    expect(screen.getByRole("button", { name: "Play gym video" })).toBeTruthy();
  });
});
