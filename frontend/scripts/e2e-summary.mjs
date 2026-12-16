// Prints the end-to-end counts from Playwright's JSON report as Markdown, for the job summary
// (ADR-014). Usage: node scripts/e2e-summary.mjs playwright-report/e2e.json
import fs from "node:fs";

const file = process.argv[2] ?? "playwright-report/e2e.json";
console.log("### End-to-end tests\n");
if (!fs.existsSync(file)) {
  console.log("No results: the end-to-end tests did not run (an earlier step failed).");
} else {
  const { stats } = JSON.parse(fs.readFileSync(file, "utf8"));
  console.log("| Passed | Flaky | Failed | Skipped | Time |\n|---|---|---|---|---|");
  console.log(`| ${stats.expected} | ${stats.flaky} | ${stats.unexpected} | ${stats.skipped} | ${Math.round(stats.duration / 1000)} s |`);
  if (stats.flaky > 0) console.log("\nFlaky tests passed only on a retry. Fix them; REVIEW.md treats them as a non-blocking issue.");
}
