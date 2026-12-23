# Adding a widget

A widget is a section of a page. Example: a `HelloQuote` widget with a heading and an author.

## 1. Define its fields

Create `web/src/content/widgets/helloQuote.ts`. The name is the widget's file name, starting
lowercase:

```ts
import { defineWidget } from "../defineWidget";

export default defineWidget({
  name: "helloQuote",
  fields: {
    heading: { type: "string", required: true },
    author: { type: "string", description: "Shown under the quote." },
  },
});
```

See [field types](adding-a-field-type.md#the-field-types) for what each field can be.

Text, images and videos are translated per locale, a link's label too; other fields are shared.
`localized: false` or `localized: true` on a field changes that; see
[Localization](localization.md#translating-content).

Then add it to `web/src/content/widgets/index.ts`:

```ts
import helloQuote from "./helloQuote";

const widgets = { /* … */ helloQuote };
```

<!-- cms:sanity -->
Studio now has the widget too: editors can add it to the Home page and other pages.
Its schema is built from this definition, by
[`studio/schemaTypes/widgets.ts`](../studio/schemaTypes/widgets.ts).
<!-- /cms:sanity -->

## 2. Write the widget

Create `web/src/widgets/HelloQuote.tsx` (the same name, starting uppercase):

```tsx
import type { WidgetData } from "../content/defineWidget";
import type definition from "../content/widgets/helloQuote";

type Props = { data?: WidgetData<typeof definition> };

const HelloQuote = (props: Props) => {
  if (!props?.data) return null;
  const idSuffix = props?.data?.idSuffix ?? "";
  const author = props?.data?.author;

  return (
    <section id={`hello-quote${idSuffix}`}>
      <h2>{props?.data?.heading}</h2>
      {author && <p>{author}</p>}
    </section>
  );
};

export default HelloQuote;
```

Rules:

- Always read `props?.data?.field`; `data` can be missing.
- No React hooks. For browser code, use `Script` (see [web/CLAUDE.md](../web/CLAUDE.md#script-component-client-interactivity)).
- A page can have the widget twice, so add `idSuffix` to every DOM id, Script id and Dynamic id.
- Show nothing for an empty optional field, not a fallback text.
- `props.data` holds the page's locale's values: the widget doesn't pick a locale itself.
- Text the widget shows itself, not from its fields (labels, screen-reader text), goes in the UI
  strings: `props?.common?.strings` (see [UI strings](localization.md#ui-strings)). Numbers, dates
  and prices go through `web/src/lib/format.ts`.

## 3. Put it on a page

- **Pages in code** (Home, Contact): add it to the page's [content in code](page-content.md#a-pages-widgets).
- **Pages published or made in Studio**: add it in Studio. <!-- cms:sanity -->

Then update the sitemap and check:

```bash
cd web
bun run sitemap
bun run validate && bun run lint && bun run typecheck && bun test
```
