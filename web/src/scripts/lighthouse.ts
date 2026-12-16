#!/usr/bin/env bun
// Runs Lighthouse CI on every page in streak.sitemap.json (each locale), with the settings and
// pass/fail rules in lighthouserc.json, then prints each page's scores and any broken rules.
// Needs Chrome or Chromium.
//
//   bun run lighthouse                                             # the dev server, http://localhost:3690
//   LIGHTHOUSE_BASE_URL=https://qa.example.com bun run lighthouse  # a deployed environment
//
// lighthouse-reports/ gets one report per page, its median run (home.html, ar-ae-contact.html…);
// .lighthouseci/ is Lighthouse CI's working folder. Both are emptied at the start of a run. In
// GitHub Actions the table also goes to the run's summary page.
import { copyFile, mkdir, rm } from "fs/promises";
import { join } from "path";

const base = (process.env.LIGHTHOUSE_BASE_URL || "http://localhost:3690").replace(/\/+$/, "");
if (!/^https?:\/\//.test(base)) {
  console.error(`LIGHTHOUSE_BASE_URL must start with http:// or https:// (got "${base}")`);
  process.exit(1);
}

const root = join(import.meta.dir, "../..");
const sitemap = (await Bun.file(join(root, "streak.sitemap.json")).json()) as { url: string }[];
const urls = [...new Set(sitemap.map(({ url }) => `${base}${url}`))];
if (urls.length === 0) {
  console.error("streak.sitemap.json has no pages");
  process.exit(1);
}

const workDir = join(root, ".lighthouseci");
const reportsDir = join(root, "lighthouse-reports");
await rm(workDir, { recursive: true, force: true });
await rm(reportsDir, { recursive: true, force: true });

console.info(`Lighthouse on ${urls.length} page(s):\n${urls.map((url) => `  ${url}`).join("\n")}`);

const lhci = Bun.spawn(["lhci", "autorun", "--config=lighthouserc.json", ...urls.map((url) => `--collect.url=${url}`)], {
  cwd: root,
  stdio: ["inherit", "inherit", "inherit"],
});
const code = await lhci.exited;

// Written by the upload in lighthouserc.json: every run, with each page's median run marked.
type ManifestEntry = { url: string; isRepresentativeRun: boolean; htmlPath: string; summary: Record<string, number> };
// Written by the assert step: one entry per broken rule and page.
type Assertion = { url: string; level: "error" | "warn"; auditId: string; auditProperty?: string; name: string; actual: number; expected: number };

const manifestFile = Bun.file(join(workDir, "reports/manifest.json"));
if (!(await manifestFile.exists())) {
  console.error("\nLighthouse wrote no results: see its log above.");
  process.exit(code || 1);
}
const pages = ((await manifestFile.json()) as ManifestEntry[]).filter((entry) => entry.isRepresentativeRun);
const assertionsFile = Bun.file(join(workDir, "assertion-results.json"));
const assertions = (await assertionsFile.exists()) ? ((await assertionsFile.json()) as Assertion[]) : [];

const pathOf = (url: string) => new URL(url).pathname.replace(/\/+$/, "") || "/";
// "/" → home, "/ar-ae/contact" → ar-ae-contact
const reportName = (url: string) => (pathOf(url) === "/" ? "home" : pathOf(url).slice(1).replace(/\//g, "-"));
const score = (value: number | undefined) => (value === undefined ? "–" : String(Math.round(value * 100)));
// categories:accessibility → accessibility; any other audit keeps its id.
const ruleName = ({ auditId, auditProperty }: Assertion) =>
  auditId === "categories" && auditProperty ? auditProperty : [auditId, auditProperty].filter(Boolean).join(".");
// Category scores are 0–1: shown out of 100 like the table.
const shown = ({ auditId }: Assertion, value: number) => (auditId === "categories" ? String(Math.round(value * 100)) : String(value));
// minScore → "≥", maxNumericValue and the other max… rules → "≤".
const bound = ({ name }: Assertion) => (name.startsWith("min") ? "≥" : name.startsWith("max") ? "≤" : name);
const problems = (url: string) =>
  assertions
    .filter((assertion) => assertion.url === url)
    .map(
      (assertion) =>
        `${assertion.level === "error" ? "✘" : "⚠"} ${ruleName(assertion)} ${shown(assertion, assertion.actual)} (needs ${bound(assertion)} ${shown(assertion, assertion.expected)})`,
    );

await mkdir(reportsDir, { recursive: true });
for (const page of pages) await copyFile(page.htmlPath, join(reportsDir, `${reportName(page.url)}.html`));

const columns = ["Perf", "A11y", "Best", "SEO"];
const keys = ["performance", "accessibility", "best-practices", "seo"];
const width = Math.max(4, ...pages.map(({ url }) => pathOf(url).length));
const errors = assertions.filter(({ level }) => level === "error").length;
const warnings = assertions.length - errors;
const verdict =
  errors > 0
    ? `✘ ${errors} rule(s) failed${warnings ? `, ${warnings} warning(s)` : ""}`
    : warnings > 0
      ? `✔ Passed, with ${warnings} warning(s)`
      : "✔ All rules passed";

console.info(
  [
    "",
    `Lighthouse: ${base}`,
    `  ${"Page".padEnd(width)}  ${columns.map((column) => column.padStart(4)).join("  ")}`,
    ...pages.flatMap(({ url, summary }) => [
      `  ${pathOf(url).padEnd(width)}  ${keys.map((key) => score(summary[key]).padStart(4)).join("  ")}`,
      ...problems(url).map((problem) => `  ${"".padEnd(width)}  ${problem}`),
    ]),
    verdict,
    `Reports: web/lighthouse-reports/ (${pages.map(({ url }) => `${reportName(url)}.html`).join(", ")})`,
    "",
  ].join("\n"),
);

const summaryPath = process.env.GITHUB_STEP_SUMMARY;
if (summaryPath) {
  const rows = pages.map(
    ({ url, summary }) => `| ${pathOf(url)} | ${keys.map((key) => score(summary[key])).join(" | ")} | ${problems(url).join("<br>")} |`,
  );
  const table = [
    `### Lighthouse: ${base}`,
    "",
    "| Page | Performance | Accessibility | Best practices | SEO | Rules |",
    "|---|---|---|---|---|---|",
    ...rows,
    "",
    `${verdict}. Each page's report is in the run's artifacts.`,
    "",
  ].join("\n");
  await Bun.write(summaryPath, (await Bun.file(summaryPath).text().catch(() => "")) + table);
}

process.exit(code);
