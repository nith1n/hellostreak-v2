#!/usr/bin/env bun
// Writes the home page's widget list into streak.sitemap.json, from the CMS or from code.
// Run it after changing the list; the dev server picks up the new sitemap by itself:
//
//   bun run sitemap
import { join } from "path";
import { home } from "../content/home";
import { sitemapWidgets, slotsOf } from "../lib/listPageSitemap";
import { getListPage } from "../source";

const path = join(import.meta.dir, "../../streak.sitemap.json");
const sitemap = (await Bun.file(path).json()) as { url: string; renderConfig: Record<string, unknown> }[];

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

await Bun.write(path, `${JSON.stringify(sitemap, null, 2)}\n`);
console.info(`Home page widgets: ${slots.map(({ id, type }) => (id === type ? id : `${id} (${type})`)).join(", ")}`);
