#!/usr/bin/env bun
// Writes the list pages into streak.sitemap.json, one entry per locale: every page with content in
// code (Home, Contact) and every page published in the CMS (its URL and widgets). Pages with another
// handler, written by hand, keep their entries. Run it
// after pages or their widgets change; the dev server picks up the new sitemap by itself:
//
//   bun run sitemap
import { join } from "path";
import { LOCALES, localePath } from "../content/locales";
import { CODE_PAGE_URLS, PAGE_SLUG, PAGE_URLS } from "../content/pages/urls";
import pages from "../content/pages";
import {
  cmsPageEntry,
  codePageEntry,
  isCmsEntry,
  isCodePageEntry,
  slotsOf,
  slugProblems,
  type SitemapEntry,
  type Slot,
} from "../lib/listPageSitemap";
import { getCmsPageList, getPage } from "../source";

const path = join(import.meta.dir, "../../streak.sitemap.json");
let sitemap = (await Bun.file(path).json()) as SitemapEntry[];

const home = sitemap.find(({ url }) => url === PAGE_URLS.home);
if (!home) throw new Error(`streak.sitemap.json has no "${PAGE_URLS.home}" page`);
const version = home.renderConfig.version;

// A page in code keeps its entry (its renderId and any other metadata); a new one gets one. Entries
// of pages in code that aren't written again (a page or a locale that was removed) leave the sitemap.
const codeEntries: SitemapEntry[] = [];
for (const name of Object.keys(pages) as (keyof typeof pages)[]) {
  let slots: Slot[] | undefined;
  // Every locale at once: the CMS is asked for the page once.
  const inLocales = await Promise.all(LOCALES.map((locale) => getPage(name, locale)));
  for (const [i, locale] of LOCALES.entries()) {
    const page = inLocales[i];
    if (!page) continue;
    slots = slotsOf(page);
    const existing = sitemap.find((e) => e.url === localePath(locale, PAGE_URLS[name]));
    codeEntries.push(codePageEntry({ name, url: PAGE_URLS[name], locale, slots }, existing, version));
  }
  if (!slots) {
    console.warn(`${PAGE_URLS[name]}: in none of the locales, left out`);
    continue;
  }
  console.info(`${PAGE_URLS[name]}: ${slots.map(({ id, type }) => (id === type ? id : `${id} (${type})`)).join(", ")}`);
}
const codeUrls = new Set(codeEntries.map(({ url }) => url));
const gone = sitemap.filter((e) => isCodePageEntry(e) && !codeUrls.has(e.url)).map(({ url }) => url);
if (gone.length) console.info(`No longer pages in code, left out: ${gone.join(", ")}`);
sitemap = [...sitemap.filter((e) => !codeUrls.has(e.url) && !isCodePageEntry(e)), ...codeEntries];

const cmsPages = await getCmsPageList();
const problems = slugProblems(cmsPages, CODE_PAGE_URLS, PAGE_SLUG);
if (problems.length) throw new Error(`Pages in the CMS that can't go into the sitemap:\n  - ${problems.join("\n  - ")}`);

const cmsEntries: SitemapEntry[] = [];
for (const { id, slug } of cmsPages) {
  const inLocales = await Promise.all(LOCALES.map((locale) => getPage(id, locale)));
  for (const [i, locale] of LOCALES.entries()) {
    const page = inLocales[i];
    if (page) cmsEntries.push(cmsPageEntry({ id, slug: slug!, locale, slots: slotsOf(page) }, version));
  }
}

// Entries of pages made in the CMS are replaced, so a page that is gone leaves the sitemap.
await Bun.write(path, `${JSON.stringify([...sitemap.filter((e) => !isCmsEntry(e)), ...cmsEntries], null, 2)}\n`);
console.info(`Pages from the CMS: ${cmsEntries.map(({ url }) => url).join(", ") || "none"}`);
