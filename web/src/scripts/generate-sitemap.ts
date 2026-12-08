#!/usr/bin/env bun
// Writes the list pages into streak.sitemap.json: every page with content in code (Home, Contact…)
// and every page published in the CMS (its URL and widgets). Other pages keep their entries. Run it
// after pages or their widgets change; the dev server picks up the new sitemap by itself:
//
//   bun run sitemap
import { join } from "path";
import { CODE_PAGE_URLS, PAGE_SLUG, PAGE_URLS } from "../content/pages/urls";
import pages from "../content/pages";
import { cmsPageEntry, codePageEntry, isCmsEntry, slotsOf, slugProblems, type SitemapEntry } from "../lib/listPageSitemap";
import { getCmsPageList, getPage } from "../source";

const path = join(import.meta.dir, "../../streak.sitemap.json");
let sitemap = (await Bun.file(path).json()) as SitemapEntry[];

const home = sitemap.find(({ url }) => url === PAGE_URLS.home);
if (!home) throw new Error(`streak.sitemap.json has no "${PAGE_URLS.home}" page`);
const version = home.renderConfig.version;

// A page in code keeps its entry (its renderId and any other metadata); a new one gets one.
for (const name of Object.keys(pages) as (keyof typeof pages)[]) {
  const url = PAGE_URLS[name];
  const page = await getPage(name);
  if (!page) throw new Error(`No content for the page "${name}"`);
  const entry = codePageEntry({ name, url, slots: slotsOf(page) }, sitemap.find((e) => e.url === url), version);
  sitemap = sitemap.some((e) => e.url === url) ? sitemap.map((e) => (e.url === url ? entry : e)) : [...sitemap, entry];
  console.info(`${url}: ${slotsOf(page).map(({ id, type }) => (id === type ? id : `${id} (${type})`)).join(", ")}`);
}

const cmsPages = await getCmsPageList();
const problems = slugProblems(cmsPages, CODE_PAGE_URLS, PAGE_SLUG);
if (problems.length) throw new Error(`Pages in the CMS that can't go into the sitemap:\n  - ${problems.join("\n  - ")}`);

const cmsEntries: SitemapEntry[] = [];
for (const { id, slug } of cmsPages) {
  const page = await getPage(id);
  if (page) cmsEntries.push(cmsPageEntry({ id, slug: slug!, slots: slotsOf(page) }, version));
}

// Entries of pages made in the CMS are replaced, so a page that is gone leaves the sitemap.
await Bun.write(path, `${JSON.stringify([...sitemap.filter((e) => !isCmsEntry(e)), ...cmsEntries], null, 2)}\n`);
console.info(`Pages from the CMS: ${cmsEntries.map(({ url }) => url).join(", ") || "none"}`);
