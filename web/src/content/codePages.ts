// URLs of the pages defined in code. Pages made in the CMS can't use them.
// Studio loads this file too, so no CMS, React or streak-forge imports here.

/** The URL of each page with content in code (pages.ts), by name. */
export const PAGE_URLS = { home: "/", contact: "/contact" } as const;

/** Every URL of a page in code: the ones above, and pages with their own handler (streak.sitemap.json). */
export const CODE_PAGE_URLS = [...Object.values(PAGE_URLS), "/docs", "/about"];

/** A CMS page's URL slug: "pricing", "blog/first-post" (lowercase words joined by hyphens, parts by slashes). */
export const PAGE_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)*$/;
