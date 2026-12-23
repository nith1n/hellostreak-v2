# Field types

## The field types

A widget's fields are set in its definition (see [Adding a widget](adding-a-widget.md)):

| Type | Value in code | In the CMS |
|---|---|---|
| `string` | `"Hello"` | One line of text |
| `text` | `"Hello…"` | Several lines |
| `strings` | `["a", "b"]` | A list of lines |
| `number` | `3` | A number |
| `boolean` | `true` | A switch |
| `color` | `"#818cf8"` | Text, checked to be a hex colour |
| `image` | `{ src: "/images/logo.svg", alt: "…" }` | An image upload, with its alt text |
| `video` | `{ src: "/videos/intro.mp4", poster: "/images/intro.jpg", title: "…" }` | A video upload, with a poster image and a title |
| `date` | `"2026-12-08"` | A date picker |
| `link` | `{ label: "Contact", href: "/contact" }` | A label and a link |
| `url` | `"/contact"` | A link on its own: a page, a section (`#features`) or a full URL |
| `list` | `[{ id: "a", title: "…" }, …]` | A list of items with the fields in `of` |

Every field can also have `required: true` and a `description` (shown in the CMS).

```ts
features: {
  type: "list",
  of: {
    title: { type: "string", required: true },
    image: { type: "image" },
  },
},
```

Each list item in code has an `id`, so don't name a field `id`.

### Images and videos

`src` and `poster` are URLs, or paths in `web/public`. Everything but `src` is optional:

- **Image**: `alt` describes it to screen readers (leave it out for decoration). `width` and
  `height` avoid layout shift; images from the CMS always have them, so give them in code if you
  know them.
- **Image from the CMS**: `src` is resized to at most 2000px wide and served as WebP or AVIF where
  the browser takes them, and `srcset` lists it in several widths. Give the `<img>` both, with a
  `sizes` for how wide it shows (HelloFeatures' cards). An image you `Preload` takes `src` only, so
  the preload and the `<img>` fetch the same file (HelloBanner). Images in code have no `srcset`.
- **Video**: `poster` is the image shown before it plays, and `title` describes it to screen readers.

A widget reads them as `props?.data?.photo?.src`, `props?.data?.photo?.alt` and so on.

### Links

Use `link` (a label and a link) or `url` (just the link) for links, not `string`: on another
locale's page, their links to the site's pages go to the page in that locale
(see [Localization](localization.md#links)).

## Adding a field type

Example: a `time` type.

1. **The type and its value**: add it to `Values` in
   [`web/src/content/defineWidget.ts`](../web/src/content/defineWidget.ts):

   ```ts
   interface Values {
     // …
     time: string;
   }
   ```

   <!-- cms:sanity -->
2. **Its CMS field**: add an entry to `fieldTypes` in
   [`studio/schemaTypes/fieldTypes.ts`](../studio/schemaTypes/fieldTypes.ts). Studio's typecheck
   fails until every type has one.

   ```ts
   time: {field: {type: 'string', placeholder: '18:30'}},
   ```

   If it needs checks, add `validate` (always) or `required` (when the field is required), like
   `color` and `image` there.

3. **Only if the CMS stores it differently from the value in code** (like `image` and `video`, which the
   CMS stores as uploaded files and the site uses as URLs):
   - reading it from the CMS: `toValue` in [`web/src/sources/sanity.ts`](../web/src/sources/sanity.ts);
   - writing it for [reset](sanity/reset.md): `toValue` in
     [`studio/scripts/pageDocument.ts`](../studio/scripts/pageDocument.ts).
   <!-- /cms:sanity -->

Then check, from the root:

```bash
cd web && bun run typecheck && bun test
```

<!-- cms:sanity -->
```bash
cd studio && bunx tsc --noEmit && bunx sanity schema validate && bun test
```
<!-- /cms:sanity -->
