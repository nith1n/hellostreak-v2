# Page content in code

The content in code is the site's starting content. Once it is published in the CMS, the CMS's
content is used instead, and [reset](sanity/reset.md) puts the CMS back to the code.

| What | File |
|---|---|
| Home | [`web/src/content/home.ts`](../web/src/content/home.ts) |
| Header | [`web/src/content/header.ts`](../web/src/content/header.ts) |
| Footer | [`web/src/content/footer.ts`](../web/src/content/footer.ts) |
| `/docs` and `/about` | [`web/src/handlers/HomeDataHandler.ts`](../web/src/handlers/HomeDataHandler.ts) (code only, not in the CMS) |

## Home

Home lists its widgets in order, by name, with their values. `PageHead` is the page's title and
description:

```ts
export const home = definePage({
  PageHead: { title: "Hello Streak", description: "…" },
  HelloBanner: { heading: "Hello, World.", backgroundImage: "https://…" },
  HelloMessage: { quote: "…" },
});
```

- **Reorder**: move the entries.
- **Remove**: delete the entry.
- **Add**: add an entry named after the widget. TypeScript checks its values against the
  widget's fields.
- **The same widget twice**: give the second one another name, with `use`:

  ```ts
  import { definePage, use } from "./definePage";

  HelloMessage: { quote: "First" },
  SecondQuote: use("HelloMessage", { quote: "Second" }),
  ```

After changing Home's widgets, run `bun run sitemap` in `web`.

## Header and footer

`header.ts` and `footer.ts` hold their fields and their content. Edit the values in `header` or
`footer`. To add a field, add it to `headerDefinition` or `footerDefinition` too, and read it in
`HelloNav.tsx` or `HelloFooter.tsx` from `props.common.header` or `props.common.footer`.

## Images

An image can be a URL or a path in `web/public`, such as `"/images/streak-logo.svg"`.

## The CMS has the old content?

The site shows what is published in the CMS, not the code. To put the CMS back to the code, see
[Resetting to the code](sanity/reset.md).
