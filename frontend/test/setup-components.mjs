// Runs before every component test file (vitest.config.mjs). jsdom-gaps.mjs stubs only what
// jsdom lacks; anything that needs real layout or CSS belongs in the end-to-end tests.
import { matchMedia } from "./jsdom-gaps.mjs"; // first: before react-dom loads
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

afterEach(() => {
  cleanup();
  matchMedia();
  vi.useRealTimers();
  window.history.replaceState(null, "", "/");
});
