# Localization

The site is built once per locale. The locales are listed in
[`web/src/content/locales.ts`](../web/src/content/locales.ts):

```ts
export const LOCALES = ["en-ae", "ar-ae"] as const;
export const DEFAULT_LOCALE: Locale = "en-ae";
```

A locale is written in lowercase: a language (`en`) or a language and region (`en-ae`). A test
checks the list.

## Translating content

Each field is translated or shared by its type:

| Field type | Per locale |
|---|---|
| `string`, `text`, `strings` | translated |
| `image`, `video` | translated as a whole: the file and its alt text or title |
| `link` | its `label` is translated, its `href` shared |
| `number`, `boolean`, `color`, `date` | shared |
| `list` | its items are the same in every locale; each item's fields follow this table |

In code, a translated field takes a value per locale, or one value for every locale:

```ts
HelloBanner: {
  heading: { "en-ae": "Hello, World.", "ar-ae": "مرحباً بالعالم." },
  cta: { label: { "en-ae": "Get Started", "ar-ae": "ابدأ الآن" }, href: "#features" },
  backgroundImage: {
    "en-ae": { src: "/images/banner-en.jpg", alt: "Summer sale" },
    "ar-ae": { src: "/images/banner-ar.jpg", alt: "تخفيضات الصيف" },
  },
  accentColor: "#818cf8",              // shared: one value
},
MapEmbed: { location: "dubai-office", zoom: 15 },      // one value: the same in every locale
```

TypeScript checks the locale names, and that shared fields have one value. Widgets don't change:
`props.data` has the page's locale's values (`heading: "مرحباً بالعالم."`).

- Text a locale has no value for is left out, so the widget shows nothing for it.
- An image or video a locale has no value for is the default locale's.
- One value for every locale suits names and code. Text written that way shows in that language
  on every locale's pages, and so does a plain image's alt text: give the image per locale, even
  with the same `src`, to translate its alt text.

### Overriding a field's default

`localized` in a widget definition makes one field translated or shared:

```ts
logo:  { type: "image", localized: false },  // the same image in every locale
code:  { type: "string", localized: false }, // a product code
theme: { type: "color", localized: true },   // a colour per locale
```

The header's logo and its links' `href` are shared this way.

### The locales a page is in

A page in code is in every locale. To leave it out of some, list the ones it is in; it isn't built
in the others:

```ts
export const pricing = definePage({ /* … */ }, { locales: ["en-ae"] });
```

A test checks that each page fills its required fields in each of its locales.

## URLs

The default locale's pages have no prefix; every other locale's pages start with its code:

| Page | en-ae (default) | ar-ae |
|---|---|---|
| Home | `/` | `/ar-ae` |
| Contact | `/contact` | `/ar-ae/contact` |
| A page made in the CMS, slug `pricing` | `/pricing` | `/ar-ae/pricing` |

A page has the same path in every locale. A CMS page's slug can't start with a locale's code
(`ar-ae/…`). With one locale in `LOCALES` the site has no prefixed URLs.

## Links

Content links to pages by their URL in the default locale (`/contact`). On another locale's page,
a link to a page of the site goes to that page in the locale: on `/ar-ae/…`, `/contact` becomes
`/ar-ae/contact`, so visitors stay in their locale.

| In content | On `/ar-ae/…` |
|---|---|
| `/contact`, `/contact#team`, `/contact?x=1` | `/ar-ae/contact`, `/ar-ae/contact#team`, `/ar-ae/contact?x=1` |
| `/pricing`, a page only in en-ae | `/pricing` (the page in the default locale) |
| `/files/a.pdf`, `#features`, `https://…`, `mailto:…`, `/ar-ae/contact` | unchanged |

Links are the `href` of `link` fields and `url` fields, in lists too; other values, such as image
paths, never change. The site's pages are the pages in code and the pages published in the CMS
(`CommonHandler` lists them once per build). Without a CMS, or before a CMS page is published,
only the pages in code count.

A widget that writes a page link itself, not from content, builds it from the page's locale:

```tsx
import { DEFAULT_LOCALE, localePath } from "../content/locales";

<a href={localePath(props?.common?.locale ?? DEFAULT_LOCALE, "/")}>Home</a>   // "/" or "/ar-ae"
```

## Language switcher

`props.common.alternates` is the page in each locale it is in, for any widget:

```ts
[
  { locale: "en-ae", label: "English", href: "/contact", current: false },
  { locale: "ar-ae", label: "العربية", href: "/ar-ae/contact", current: true },
]
```

Each locale is named in its own language; two locales with one language get their region
("English (United States)"). HelloNav shows them as `English · العربية`, in the nav and the mobile
menu: the current one as text, the others as links. It shows nothing for a page in one locale.

To name a locale differently, set it in `LOCALE_LABELS` in `web/src/content/locales.ts`:

```ts
export const LOCALE_LABELS: Partial<Record<Locale, string>> = { "en-ae": "EN", "ar-ae": "ع" };
```

## UI strings

Text a widget shows that isn't content of one use of it (button labels, screen-reader text, small
hints) is in `web/src/content/strings.ts`, translated like any content:

```ts
export const stringsDefinition = defineWidget({
  name: "strings",
  fields: {
    menuToggle: { type: "string", description: "Read by screen readers on the menu button." },
    mapOf: { type: "string", description: "Read by screen readers on a map. {name} becomes the location's name." },
    // …
  },
});

export const strings: StringsContent = {
  menuToggle: { "en-ae": "Toggle menu", "ar-ae": "إظهار القائمة أو إخفاؤها" },
  mapOf: { "en-ae": "Map of {name}", "ar-ae": "خريطة {name}" },
};
```

Widgets read them in the page's locale from `props.common.strings`; `fill` puts values in the
`{placeholders}`:

```tsx
import { fill } from "../content/strings";

const strings = props?.common?.strings;
<button aria-label={strings?.menuToggle || undefined}>…</button>
<iframe title={strings?.mapOf ? fill(strings.mapOf, { name: location.name }) : location.name} … />
```

- Text editors change per page belongs in the widget's fields instead.
- To add a string, add a field to `stringsDefinition` and its value in every locale (a test checks
  every locale has one, with the same placeholders).
  <!-- cms:sanity -->
- In Studio they are the **Site strings** document, next to the header and footer, with no Locales.
  Once it is published, Sanity's values are used; `bun run reset strings` writes the code's. A
  string Sanity has no text for, in a locale or at all, uses the code's: a string a new widget
  adds shows before editors fill it in.
  <!-- /cms:sanity -->
- A string with no text shows nothing.
- A Script gets them through `options`, like any value (see `ContactForm`).
- `{name}` is replaced as it is: no plural forms ("1 day" / "2 days").

## Numbers, dates and prices

`web/src/lib/format.ts` formats for a locale with the built-in `Intl`:

```ts
import { formatDate, formatNumber, formatPrice } from "../lib/format";

formatNumber(locale, 1234.5);         // en-ae "1,234.5"
formatDate(locale, "2026-12-08");     // en-ae "8 December 2026", ar-ae "8 ديسمبر 2026"
formatPrice(locale, 99, "AED");       // en-ae "AED 99.00", ar-ae "‏99.00 د.إ.‏"
```

`locale` is `props?.common?.locale ?? DEFAULT_LOCALE`. The digits and separators are the locale's
(ar-AE uses Latin digits); pass Intl options to change them, such as
`formatNumber(locale, n, { numberingSystem: "arab" })`. Dates are formatted in UTC, so a date is the
same day everywhere. In a Script, pass `htmlLang(locale)` through `options` and use
`new Intl.NumberFormat(options.lang)` (HelloNav's streak count does).

## SEO

With `SITE_URL` set (the site's address, such as `https://www.example.com`), every page's
`<head>` has its canonical URL and, for a page in more than one locale, the page in each locale:

```html
<link rel="canonical" href="https://www.example.com/ar-ae/contact">
<link rel="alternate" hreflang="en-AE" href="https://www.example.com/contact">
<link rel="alternate" hreflang="ar-AE" href="https://www.example.com/ar-ae/contact">
<link rel="alternate" hreflang="x-default" href="https://www.example.com/contact">
```

`x-default` is the default locale's page; a page that isn't in the default locale has none.
Without `SITE_URL` (local development) there are no canonical or hreflang links. The handlers
read it when the pages are rendered, so each environment needs it where the pages are rendered
(see [New project](new-project.md)).

## Sitemap

`bun run sitemap` writes one entry per page per locale. The entry's metadata has the locale, which
the layout uses for `<html lang dir>` (`ar-ae` → `lang="ar-AE" dir="rtl"`; ar, he, fa and ur are
right to left) and the handler passes to widgets as `props.common.locale`. The default locale's
entries keep their renderIds (`contactRenderId`); the others end with the locale
(`contactRenderId-ar-ae`, `page-<id>-ar-ae`).

After adding or removing a locale, run `bun run sitemap` in `web`; entries of a removed locale
leave the sitemap. A page that isn't in a locale gets no entry there.

<!-- cms:sanity -->
## The CMS

In Sanity a translated field is one input per locale, stored as `{ en_ae: …, ar_ae: … }`. Pages
(those in code and those made in Studio) have a **Locales** field: they are built in the ticked
locales only, and a required field must be filled in those. Once a page in code is published, its
Locales replace `definePage`'s. The header and footer have none: they are in every locale. See
[Editing in Studio](sanity/editing.md#translations).

- `web/src/sources/sanity.ts` reads `{ en_ae, ar_ae }` as `{ "en-ae", "ar-ae" }`, so the rest of
  the site treats CMS content like content in code. A value stored before its field was translated
  (a plain string) is the same in every locale.
- `bun run reset` writes every locale; `--locale ar-ae` writes one
  (see [Resetting to the code](sanity/reset.md)).
- After a locale is added in `locales.ts`, Studio has its inputs; fill them in, or reset that locale.
<!-- /cms:sanity -->
