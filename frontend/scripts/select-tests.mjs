// Chooses which tests a change needs (ADR-014): "none" for documentation and tooling only,
// "full" when unsure, otherwise "affected": the static checks, all of Vitest, and the
// end-to-end specs that the changed files map to. Unit and component tests always run in full
// (they take seconds); only end-to-end specs are selected.
//
// Usage, from frontend/: node scripts/select-tests.mjs --base <commit>
// Without a base (or if git fails) the decision is "full". In GitHub Actions it writes
// run=true|false and e2e=all|none|<spec paths> to $GITHUB_OUTPUT, and its reasons to the
// job summary.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const SPECS = ["navigation", "join", "events", "pages"];

// A change made only of these runs no tests (paths from the repository root).
const DOCS = [/^docs\//, /^[^/]+\.md$/, /^LICENSE$/, /^scripts\//, /^\.github\/dependabot\.yml$/,
  /^docker-compose\.yml$/, /^frontend\/Dockerfile$/, /^frontend\/\.dockerignore$/, /^\.env\.example$/];

// A change to any of these runs everything.
const SHARED = [/^frontend\/package(-lock)?\.json$/, /^frontend\/(next\.config\.ts|tsconfig\.json|eslint\.config\.mjs|postcss\.config\.mjs)$/,
  /^frontend\/(vitest|playwright)\.config\.mjs$/, /^frontend\/test\//, /^frontend\/e2e\/(fixtures|server)\.mjs$/,
  /^frontend\/scripts\/select-tests\.mjs$/, /^\.github\/(workflows|actions)\//, /^\.gitattributes$/];

// The end-to-end map, for paths under frontend/. The first row that matches wins.
const MAP = [
  { name: "a test file", path: /\.test\.(mjs|jsx)$/, specs: [] },
  { name: "an end-to-end spec", path: /^e2e\/([\w-]+)\.spec\.mjs$/, specs: match => [match[1]] },
  { name: "layout, styles, site details or routing", specs: SPECS,
    path: /^(app\/(layout\.tsx|globals\.css|not-found\.tsx)|lib\/content\.ts|content\/site\.json|cloudfront\/)/ },
  { name: "header or footer", specs: ["navigation", "join", "pages"],
    path: /^components\/(HeaderNav|NavLinks|SiteHeader|SiteFooter|InstagramButton)\.tsx$/ },
  { name: "privacy policy or terms", specs: ["navigation", "join", "pages"],
    path: /^(app\/(privacy|terms)\/|components\/LegalPage\.tsx$|content\/(privacy|terms)\.html$)/ },
  { name: "Home, prices, photos or media", specs: ["pages", "join"],
    path: /^(app\/page\.tsx|components\/(HeroVideo|PriceList|JoinButton|JoinCta|Marquee|MemberRow|Coaches|GymMap)\.tsx|content\/(prices|prices\.sample|photos)\.json|lib\/format\.ts|public\/)/ },
  { name: "About Us or Contact", specs: ["pages", "join"],
    path: /^(app\/(about|contact)\/|components\/(PageHero|SocialIcon|Placeholder)\.tsx)/ },
  { name: "events", specs: ["events", "pages"],
    path: /^(app\/events\/|components\/EventsCalendar\.tsx|lib\/events\.ts|content\/(events|events\.sample)\.json|scripts\/write-ics\.mjs)/ },
  { name: "robots, sitemap, link preview photo, site icon or a static check", specs: [],
    path: /^(app\/((robots|sitemap)\.ts|opengraph-image\.(jpg|alt\.txt)|favicon\.ico|icon\.png)|scripts\/check-(seo|links)\.mjs)$/ },
];

/** One changed file's rule: docs, full, or the end-to-end specs it needs. */
export function classify(file) {
  if (DOCS.some(rule => rule.test(file))) return { kind: "docs", rule: "documentation or tooling" };
  if (SHARED.some(rule => rule.test(file))) return { kind: "full", rule: "a shared file" };
  if (file.startsWith("frontend/")) {
    const path = file.slice("frontend/".length);
    for (const row of MAP) {
      const match = path.match(row.path);
      if (match) return { kind: "specs", rule: row.name, specs: typeof row.specs === "function" ? row.specs(match) : row.specs };
    }
  }
  return { kind: "full", rule: "no rule matches" };
}

/**
 * The decision for a list of changed files; files is null when there is no usable base.
 * exists(spec) says whether e2e/<spec>.spec.mjs is still there: a deleted spec is left out,
 * because Playwright fails when asked for a file that matches no tests.
 */
export function select(files, exists = () => true) {
  if (files === null) return { decision: "full", e2e: "all", reason: "there is no base commit to compare with", files: [] };
  const rows = files.map(file => ({ file, ...classify(file) }));
  if (rows.length === 0) return { decision: "none", e2e: "none", reason: "no files changed", files: rows };
  const full = rows.find(row => row.kind === "full");
  if (full) return { decision: "full", e2e: "all", reason: `${full.file}: ${full.rule}`, files: rows };
  if (rows.every(row => row.kind === "docs")) return { decision: "none", e2e: "none", reason: "every changed file is documentation or tooling outside the site", files: rows };
  const wanted = [...new Set(rows.flatMap(row => row.specs ?? []))];
  const specs = wanted.filter(spec => exists(spec));
  const missing = wanted.filter(spec => !specs.includes(spec));
  const e2e = SPECS.every(spec => specs.includes(spec)) ? "all"
    : specs.length === 0 ? "none" : specs.map(spec => `e2e/${spec}.spec.mjs`).join(" ");
  return { decision: "affected", e2e, reason: "site files changed, and each matches a rule", files: rows, missing };
}

/** The job summary: the decision, why, and what is skipped. */
export function summary(result, base) {
  const lines = [`### Test selection: ${result.decision}`, "", `Compared with \`${base || "nothing"}\`: ${result.reason}.`, ""];
  if (result.files.length > 0) {
    lines.push("| Changed file | Rule | End-to-end specs |", "|---|---|---|");
    for (const row of result.files) lines.push(`| \`${row.file}\` | ${row.rule} | ${row.kind === "specs" ? row.specs.join(", ") || "none" : row.kind === "full" ? "all" : "–"} |`);
    lines.push("");
  }
  const ran = result.e2e === "all" ? SPECS : result.e2e === "none" ? [] : result.e2e.split(" ").map(spec => spec.slice(4, -9));
  if (result.decision === "none") lines.push("**Runs:** nothing. **Skipped:** lint, Vitest, both builds and their checks, and every end-to-end spec.");
  else lines.push(`**Runs:** lint, all of Vitest, both builds and their checks, and end-to-end: ${ran.join(", ") || "none"}.`,
    `**Skipped:** ${SPECS.filter(spec => !ran.includes(spec)).join(", ") || "nothing"}.`);
  if (result.missing?.length) lines.push(`**Not run, the file is deleted:** ${result.missing.join(", ")}.`);
  return lines.join("\n") + "\n";
}

function main() {
  const at = process.argv.indexOf("--base");
  const base = at > 0 ? (process.argv[at + 1] ?? "") : "";
  let result;
  try {
    const files = base ? execFileSync("git", ["diff", "--name-only", "--no-renames", base, "HEAD"], { encoding: "utf8" }).split("\n").filter(Boolean) : null;
    const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
    result = select(files, spec => fs.existsSync(path.join(root, "frontend", "e2e", `${spec}.spec.mjs`)));
  } catch (error) {
    result = { decision: "full", e2e: "all", reason: `the selector failed (${String(error.message).split("\n")[0]})`, files: [] };
  }
  const text = summary(result, base);
  console.log(text);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `run=${result.decision !== "none"}\ne2e=${result.e2e}\n`);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
