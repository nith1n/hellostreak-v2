#!/usr/bin/env bun
// Runs Lighthouse CI on every page in streak.sitemap.json (each locale), with the settings and
// pass/fail rules in lighthouserc.json. Reports go to .lighthouseci/. Needs Chrome or Chromium.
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

const lhci = Bun.spawn(["lhci", "autorun", "--config=lighthouserc.json", ...urls.map((url) => `--collect.url=${url}`)], {
  cwd: join(import.meta.dir, "../.."),
  stdio: ["inherit", "inherit", "inherit"],
});
process.exit(await lhci.exited);
