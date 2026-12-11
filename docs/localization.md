# Localization

The site is built once per locale. The locales are listed in
[`web/src/content/locales.ts`](../web/src/content/locales.ts):

```ts
export const LOCALES = ["en-ae", "ar-ae"] as const;
export const DEFAULT_LOCALE: Locale = "en-ae";
```

A locale is written in lowercase: a language (`en`) or a language and region (`en-ae`). A test
checks the list.

## URLs

The default locale's pages have no prefix; every other locale's pages start with its code:

| Page | en-ae (default) | ar-ae |
|---|---|---|
| Home | `/` | `/ar-ae` |
| About | `/about` | `/ar-ae/about` |
| A page made in the CMS, slug `pricing` | `/pricing` | `/ar-ae/pricing` |

A page has the same path in every locale. A CMS page's slug can't start with a locale's code
(`ar-ae/…`). With one locale in `LOCALES` the site has no prefixed URLs.

## Sitemap

`bun run sitemap` writes one entry per page per locale. The entry's metadata has the locale, which
the layout uses for `<html lang dir>` (`ar-ae` → `lang="ar-AE" dir="rtl"`; ar, he, fa and ur are
right to left) and the handler passes to widgets as `props.common.locale`. The default locale's
entries keep their renderIds (`aboutRenderId`); the others end with the locale
(`aboutRenderId-ar-ae`, `page-<id>-ar-ae`).

After adding or removing a locale, run `bun run sitemap` in `web`; entries of a removed locale
leave the sitemap.
