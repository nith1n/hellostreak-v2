# Sanity setup

The CMS (Sanity) lets editors change the site's content. The site works without it: everything then comes
from the [content in code](../page-content.md).

## What editors can change

| In Studio | What |
|---|---|
| Home, Contact | The pages in code: title, description and their widgets |
| Pages | Pages editors create, each with its own URL |
| Header, Footer | Logo, links, button, tagline and copyright |

`/docs` and `/about` are only in code.

The fields come from the code (`web/src/content/`), so Studio always matches the widgets. There
are no default values in the CMS: a widget added in Studio starts empty.

## Connect the site

In `web`, copy `.env.example` to `.env.local`:

```bash
SANITY_PROJECT_ID=29qh9g9v
SANITY_DATASET=development
```

The site reads only **published** content. Without these values, it uses the code.

## Run Studio

```bash
cd studio
bun run dev                                    # http://localhost:3333, "development" dataset
SANITY_STUDIO_DATASET=production bun run dev   # the "production" dataset
```

## Where the code is

| Part | File |
|---|---|
| Reading from the CMS (the only web code that knows which CMS is used) | [`web/src/sources/sanity.ts`](../../web/src/sources/sanity.ts) |
| CMS or code? | [`web/src/source.ts`](../../web/src/source.ts) |
| Studio schema, built from the widget definitions | [`studio/schemaTypes/`](../../studio/schemaTypes/) |
| Studio menu (pages in code, Pages, Header, Footer) | [`studio/sanity.config.ts`](../../studio/sanity.config.ts) |
| Reset command | [`studio/scripts/reset.ts`](../../studio/scripts/reset.ts) |

## Next

- [Editing in Studio](editing.md)
- [Resetting to the code](reset.md)
