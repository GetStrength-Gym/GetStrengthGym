import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Two projects (ADR-014): unit tests (*.test.mjs) run in Node; component tests (*.test.jsx) run
// in jsdom with React Testing Library. Forks, because the content tests call process.chdir().
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } }, // tsconfig's "@/*"
  test: {
    exclude: ["node_modules/**", ".next/**", "out/**"],
    pool: "forks",
    unstubEnvs: true,
    // Used by `npm run test:coverage`, which every CI test run uses (ADR-014 D8). Every file in
    // lib/ and components/ counts, tested or not, so a new untested file lowers the numbers.
    // The thresholds are ADR-014's proposed start; open question Q7 can change them.
    coverage: {
      provider: "v8",
      include: ["lib/**/*.{ts,mjs}", "components/**/*.tsx"],
      exclude: ["**/*.test.*", "lib/content-fixture.mjs"], // the fixture is test support
      reporter: ["text"],
      thresholds: {
        "lib/**": { lines: 90, branches: 90 },
        "components/**": { lines: 80, branches: 80 },
      },
    },
    projects: [
      { test: { name: "unit", include: ["**/*.test.mjs"] } },
      {
        plugins: [react()],
        test: { name: "components", include: ["**/*.test.jsx"], environment: "jsdom", setupFiles: ["./test/setup-components.mjs"] },
      },
    ],
  },
});
