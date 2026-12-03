#!/usr/bin/env bun
// Writes the list pages into streak.sitemap.json: Home's widget list, and every page published in
// the CMS (its URL and widgets). Pages in code keep their entries. Run it after pages or their
// widgets change; the dev server picks up the new sitemap by itself:
//
//   bun run sitemap
import { join } from "path";
import { CODE_PAGE_URLS, PAGE_SLUG } from "../content/codePages";
import { home } from "../content/home";
import { cmsPageEntry, isCmsEntry, sitemapWidgets, slotsOf, slugProblems, type SitemapEntry } from "../lib/listPageSitemap";
import { getCmsPageList, getListPage, getPage } from "../source";

const path = join(import.meta.dir, "../../streak.sitemap.json");
const sitemap = (await Bun.file(path).json()) as SitemapEntry[];

const entry = sitemap.find(({ url }) => url === "/");
if (!entry) throw new Error('streak.sitemap.json has no "/" page');

const slots = slotsOf(await getListPage("home", home));
entry.renderConfig = {
  ...entry.renderConfig,
  metadata: { ...(entry.renderConfig.metadata as object), widgets: slots },
  dataHandler: "ListPageHandler",
  rootLayout: "ListPageLayout",
  widgets: sitemapWidgets(slots),
};

const cmsPages = await getCmsPageList();
const problems = slugProblems(cmsPages, CODE_PAGE_URLS, PAGE_SLUG);
if (problems.length) throw new Error(`Pages in the CMS that can't go into the sitemap:\n  - ${problems.join("\n  - ")}`);

const cmsEntries: SitemapEntry[] = [];
for (const { id, slug } of cmsPages) {
  const page = await getPage(id);
  if (page) cmsEntries.push(cmsPageEntry({ id, slug: slug!, slots: slotsOf(page) }, entry.renderConfig.version));
}

// Entries of pages made in the CMS are replaced, so a page that is gone leaves the sitemap.
await Bun.write(path, `${JSON.stringify([...sitemap.filter((e) => !isCmsEntry(e)), ...cmsEntries], null, 2)}\n`);
console.info(`Home page widgets: ${slots.map(({ id, type }) => (id === type ? id : `${id} (${type})`)).join(", ")}`);
console.info(`Pages from the CMS: ${cmsEntries.map(({ url }) => url).join(", ") || "none"}`);
