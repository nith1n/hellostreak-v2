// URLs of the pages defined in code (streak.sitemap.json). Pages made in the CMS can't use them.
// Studio loads this file too, so no CMS, React or streak-forge imports here.
export const CODE_PAGE_URLS = ["/", "/docs", "/about"];

/** A CMS page's URL slug: "pricing", "blog/first-post" (lowercase words joined by hyphens, parts by slashes). */
export const PAGE_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)*$/;
