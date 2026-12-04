# Field types

## The field types

A widget's fields are set in its definition (see [Adding a widget](adding-a-widget.md)):

| Type | Value in code | In Studio |
|---|---|---|
| `string` | `"Hello"` | One line of text |
| `text` | `"Hello…"` | Several lines |
| `strings` | `["a", "b"]` | A list of lines |
| `number` | `3` | A number |
| `boolean` | `true` | A switch |
| `color` | `"#818cf8"` | Text, checked to be a hex colour |
| `image` | `"https://…"` or `"/images/logo.svg"` (in `web/public`) | An image upload |
| `link` | `{ label: "Docs", href: "/docs" }` | A label and a link |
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

## Adding a field type

Example: a `date` type. Change these places:

1. **The type and its value**: add it to `Values` in
   [`web/src/content/defineWidget.ts`](../web/src/content/defineWidget.ts):

   ```ts
   interface Values {
     // …
     date: string;
   }
   ```

2. **Its CMS field**: add a `case` to `typeOf` in
   [`studio/schemaTypes/widgets.ts`](../studio/schemaTypes/widgets.ts). Add checks to
   `validationOf` in the same file if it needs any.

   ```ts
   case 'date':
     return {type: 'date'}
   ```

3. **Only if the CMS stores it differently from the value in code** (like `image`, which the CMS
   stores as an asset and the site uses as a URL):
   - reading it from the CMS: `toValue` in [`web/src/sources/sanity.ts`](../web/src/sources/sanity.ts);
   - writing it for [reset](sanity/reset.md): `toValue` in
     [`studio/scripts/pageDocument.ts`](../studio/scripts/pageDocument.ts).

Then check both sides:

```bash
cd web && bun run typecheck && bun test
cd ../studio && bunx sanity schema validate && bun test
```
