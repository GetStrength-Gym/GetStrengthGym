// Vitest runs the unit tests (ADR-014). Test files are .mjs (or .jsx) so `next build`'s
// type-check never sees them.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["**/*.test.mjs"],
    exclude: ["node_modules/**", ".next/**", "out/**"],
    // Child processes, not worker threads: the content tests call process.chdir(), which a
    // worker thread cannot. Each test file gets its own process.
    pool: "forks",
  },
});
