#!/usr/bin/env bun
// Runs Lighthouse CI on every page in streak.sitemap.json (each locale), with the settings and
// pass/fail rules in lighthouserc.json. Reports go to .lighthouseci/. Needs Chrome or Chromium.
// In GitHub Actions it also writes each page's scores to the run's summary page.
//
//   bun run lighthouse                                             # the dev server, http://localhost:3690
//   LIGHTHOUSE_BASE_URL=https://qa.example.com bun run lighthouse  # a deployed environment
import { join } from "path";

const base = (process.env.LIGHTHOUSE_BASE_URL || "http://localhost:3690").replace(/\/+$/, "");
if (!/^https?:\/\//.test(base)) {
  console.error(`LIGHTHOUSE_BASE_URL must start with http:// or https:// (got "${base}")`);
  process.exit(1);
}

const sitemap = (await Bun.file(join(import.meta.dir, "../../streak.sitemap.json")).json()) as { url: string }[];
const urls = [...new Set(sitemap.map(({ url }) => `${base}${url}`))];
if (urls.length === 0) {
  console.error("streak.sitemap.json has no pages");
  process.exit(1);
}

console.info(`Lighthouse on ${urls.length} page(s):\n${urls.map((url) => `  ${url}`).join("\n")}`);

const root = join(import.meta.dir, "../..");
const lhci = Bun.spawn(["lhci", "autorun", "--config=lighthouserc.json", ...urls.map((url) => `--collect.url=${url}`)], {
  cwd: root,
  stdio: ["inherit", "inherit", "inherit"],
});
const code = await lhci.exited;

// Each page's median run, as written by the filesystem upload in lighthouserc.json.
type ManifestEntry = { url: string; isRepresentativeRun: boolean; summary: Record<string, number> };
const summaryPath = process.env.GITHUB_STEP_SUMMARY;
const manifest = Bun.file(join(root, ".lighthouseci/manifest.json"));
if (summaryPath && (await manifest.exists())) {
  const entries = ((await manifest.json()) as ManifestEntry[]).filter((entry) => entry.isRepresentativeRun);
  const score = (value: number | undefined) => (value === undefined ? "–" : String(Math.round(value * 100)));
  const rows = entries.map(
    ({ url, summary }) =>
      `| ${new URL(url).pathname} | ${score(summary.performance)} | ${score(summary.accessibility)} | ${score(summary["best-practices"])} | ${score(summary.seo)} |`,
  );
  const table = [
    `### Lighthouse: ${base}`,
    "",
    "| Page | Performance | Accessibility | Best practices | SEO |",
    "|---|---|---|---|---|",
    ...rows,
    "",
    code === 0 ? "All assertions passed." : "Some assertions failed: see the log, and the reports in the run's artifacts.",
    "",
  ].join("\n");
  await Bun.write(summaryPath, (await Bun.file(summaryPath).text().catch(() => "")) + table);
}

process.exit(code);
