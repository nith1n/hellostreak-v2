// Links in a locale: on another locale's page, a link to a page of the site goes to that page in
// the locale ("/contact" → "/ar-ae/contact"), if the page is in it. Links are the href of link fields
// and url fields; other values, such as image paths, are left as they are.
// A CMS's schema is built from this file too, so no CMS, React or streak-forge imports here.
import type { Fields } from "./defineWidget";
import { DEFAULT_LOCALE, localePath, type Locale } from "./locales";

/**
 * A page of the site: its name (a page in code, or a CMS document's id), its URL in the default
 * locale, and the locales it is in.
 */
export interface SitePage {
  name: string;
  url: string;
  locales: readonly Locale[];
}

type Raw = Record<string, unknown>;

/**
 * A link in a locale. Only a path to a page of the site that is in the locale changes; a section
 * ("#features"), a full URL, a file ("/files/a.pdf") or a page that isn't in the locale doesn't.
 */
export const pageHref = (href: string, locale: Locale, pages: readonly SitePage[]): string => {
  if (locale === DEFAULT_LOCALE || !href.startsWith("/") || href.startsWith("//")) return href;
  const [, path = "", rest = ""] = href.match(/^([^?#]*)(.*)$/) ?? [];
  const url = path.length > 1 ? path.replace(/\/$/, "") : path;
  const page = pages.find((p) => p.url === url);
  return page?.locales.includes(locale) ? `${localePath(locale, page.url)}${rest}` : href;
};

const linkIn = (type: string, value: unknown, locale: Locale, pages: readonly SitePage[]): unknown => {
  if (type === "url" && typeof value === "string") return pageHref(value, locale, pages);
  if (type === "link" && value && typeof value === "object" && typeof (value as Raw).href === "string") {
    return { ...(value as Raw), href: pageHref((value as Raw).href as string, locale, pages) };
  }
  return value;
};

/** A set of fields' values in a locale with their links in that locale, in lists too. */
export const localizeLinks = <D extends object>(fields: Fields, data: D, locale: Locale, pages: readonly SitePage[]): D =>
  Object.fromEntries(
    Object.entries(data).map(([name, value]) => {
      const field = fields[name];
      if (!field) return [name, value];
      if (field.type === "list" && Array.isArray(value)) {
        return [name, value.map((item: Raw) => localizeLinks(field.of, item, locale, pages))];
      }
      return [name, linkIn(field.type, value, locale, pages)];
    }),
  ) as D;
