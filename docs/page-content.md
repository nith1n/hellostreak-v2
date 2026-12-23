# Page content in code

The content in code is the site's starting content. Once it is published in a CMS, the CMS's
content is used instead.

<!-- cms:sanity -->
[Reset](sanity/reset.md) puts the CMS back to the code.
<!-- /cms:sanity -->

| What | File |
|---|---|
| Home | [`web/src/content/pages/home.ts`](../web/src/content/pages/home.ts) |
| Contact | [`web/src/content/pages/contact.ts`](../web/src/content/pages/contact.ts) |
| Header | [`web/src/content/header.ts`](../web/src/content/header.ts) |
| Footer | [`web/src/content/footer.ts`](../web/src/content/footer.ts) |

## A page's widgets

A page, such as Home, lists its widgets in order, by name, with their values. `PageHead` is the page's title and
description:

```ts
export const home = definePage({
  PageHead: { title: { "en-ae": "Hello Streak", "ar-ae": "…" }, description: { "en-ae": "…", "ar-ae": "…" } },
  HelloBanner: { heading: { "en-ae": "Hello, World.", "ar-ae": "مرحباً بالعالم." }, backgroundImage: { src: "https://…" } },
  HelloFeatures: { heading: { "en-ae": "…", "ar-ae": "…" }, features: [] },
});
```

Translated fields take a value per locale (`{ "en-ae": …, "ar-ae": … }`) or one value for every
locale; see [Localization](localization.md#translating-content).

- **Reorder**: move the entries.
- **Remove**: delete the entry.
- **Add**: add an entry named after the widget. TypeScript checks its values against the
  widget's fields.
- **The same widget twice**: give the second one another name, with `use`:

  ```ts
  import { definePage, use } from "./definePage";

  HelloBanner: { heading: "First" },
  SecondBanner: use("HelloBanner", { heading: "Second" }),
  ```

After changing a page's widgets, run `bun run sitemap` in `web`.

## Adding a page

Example: `/pricing`.

1. Create `web/src/content/pages/pricing.ts` with its widgets, like `contact.ts`:

   ```ts
   import { definePage } from "../definePage";

   export const pricing = definePage({
     PageHead: { title: "Pricing", description: "…" },
     HelloBanner: { heading: "Pricing" },
   });
   ```

2. Add it to [`web/src/content/pages/index.ts`](../web/src/content/pages/index.ts):
   `const pages = { home, contact, pricing };`
3. Give it a URL in [`web/src/content/pages/urls.ts`](../web/src/content/pages/urls.ts):
   `PAGE_URLS = { …, pricing: "/pricing" }`.
4. In `web`, run `bun run sitemap`. It adds the page in every locale (`/pricing`, `/ar-ae/pricing`).

<!-- cms:sanity -->
The CMS gets a Pricing document by itself. Until it is published there, the site uses the content
in code; to put it in the CMS, [reset](sanity/reset.md) it: `bun run reset pricing`.
<!-- /cms:sanity -->

To link to it, add it to the header's links in `header.ts`.

## Header and footer

`header.ts` and `footer.ts` hold their fields and their content. Edit the values in `header` or
`footer`. To add a field, add it to `headerDefinition` or `footerDefinition` too, and read it in
`HelloNav.tsx` or `HelloFooter.tsx` from `props.common.header` or `props.common.footer`.

## Images

An image is its `src` (a URL or a path in `web/public`) and its alt text:
`{ src: "/images/streak-logo.svg", alt: "Streak.js" }`, or one per locale
(`{ "en-ae": { src, alt }, "ar-ae": { src, alt } }`). Videos are like this too, with a poster
image and a title. See [Images and videos](adding-a-field-type.md#images-and-videos).

## Removing a page

1. Delete its file in `web/src/content/pages/`, and take it out of `pages/index.ts` and
   `PAGE_URLS` in `pages/urls.ts`.
2. Remove its links, such as in the header's links in `header.ts`.
3. In `web`, run `bun run sitemap`. It leaves the page out in every locale.

Its document stays in the CMS; delete it in Studio if it isn't needed. <!-- cms:sanity -->

<!-- cms:sanity -->
## The CMS has the old content?

The site shows what is published in the CMS, not the code. To put the CMS back to the code, see
[Resetting to the code](sanity/reset.md).
<!-- /cms:sanity -->
