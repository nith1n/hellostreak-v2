// Every page with content in code, by name. A page's name is its document id in the CMS, and its
// URL is in PAGE_URLS (urls.ts).
import { about } from "./about";
import { contact } from "./contact";
import { docs } from "./docs";
import { home } from "./home";
import { localesOf } from "../definePage";
import type { SitePage } from "../localizeLinks";
import { PAGE_URLS } from "./urls";

const pages = { home, docs, about, contact };

/** Every page in code: its URL in the default locale and the locales it is in. */
export const codeSitePages = (): SitePage[] =>
  Object.entries(pages).map(([name, page]) => ({
    name,
    url: PAGE_URLS[name as keyof typeof pages],
    locales: localesOf(page),
  }));

export default pages;
