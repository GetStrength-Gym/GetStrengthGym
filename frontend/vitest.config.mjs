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
    projects: [
      { test: { name: "unit", include: ["**/*.test.mjs"] } },
      {
        plugins: [react()],
        test: { name: "components", include: ["**/*.test.jsx"], environment: "jsdom", setupFiles: ["./test/setup-components.mjs"] },
      },
    ],
  },
});
