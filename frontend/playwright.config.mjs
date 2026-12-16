import { defineConfig } from "@playwright/test";

// End-to-end tests (ADR-014): Chromium only, a phone and a desktop, against a production-mode
// build in out/ served by e2e/server.mjs, which routes requests through the CloudFront function.
// Build first: SITE_ENV=production SITE_URL=https://example.test npm run build
const port = 4173;

export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.spec.mjs",
  forbidOnly: !!process.env.CI, // a stray test.only fails CI
  retries: process.env.CI ? 1 : 0, // a test that passes on retry is reported as flaky
  // In CI, also a JSON report: scripts/e2e-summary.mjs puts its counts in the job summary.
  reporter: process.env.CI ? [["list"], ["github"], ["json", { outputFile: "playwright-report/e2e.json" }]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    browserName: "chromium",
    trace: "off",
    launchOptions: {
      // Optional: a Chromium already on this machine, instead of `npx playwright install chromium`.
      executablePath: process.env.CHROMIUM_PATH || undefined,
      // Routes in e2e/fixtures.mjs answer every third-party request, but Chromium can still open
      // connections on its own (preconnects to the map's origin). With no proxy and only the
      // local server resolvable, nothing leaves the machine.
      args: ["--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"],
    },
  },
  projects: [
    { name: "phone", use: { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: { command: `node e2e/server.mjs out ${port}`, url: `http://127.0.0.1:${port}/`, reuseExistingServer: !process.env.CI },
});
