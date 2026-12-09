# Sanity setup

The CMS (Sanity) lets editors change the site's content. The site works without it: everything then comes
from the [content in code](../page-content.md).

## What editors can change

| In Studio | What |
|---|---|
| Home, Docs, About, Contact | The pages in code: title, description and their widgets |
| Pages | Pages editors create, each with its own URL |
| Header, Footer | Logo, links, button, tagline and copyright |

The fields come from the code (`web/src/content/`), so Studio always matches the widgets. There
are no default values in the CMS: a widget added in Studio starts empty.

## Set up your project

1. Create a project at [sanity.io/manage](https://www.sanity.io/manage), with a public dataset
   named `development` (and `production` later). Note its project id.
2. In `studio`, copy `.env.example` to `.env.local` and set the project id:

   ```bash
   SANITY_STUDIO_PROJECT_ID=your-project-id
   SANITY_STUDIO_DATASET=development
   ```

3. Put the content in code into the CMS: `bun run reset all --publish` in `studio`
   (see [Resetting to the code](reset.md)).
4. In `web`, copy `.env.example` to `.env.local` with the same project and dataset:

   ```bash
   CMS=sanity
   SANITY_PROJECT_ID=your-project-id
   SANITY_DATASET=development
   ```

The site reads only **published** content. Without `CMS`, or with `CMS=none`, it uses only the code.

## Run Studio

```bash
cd studio
bun run dev                                    # http://localhost:3333, "development" dataset
SANITY_STUDIO_DATASET=production bun run dev   # the "production" dataset
```

## Deploy Studio

Studio is hosted by Sanity at `<name>.sanity.studio`. Its schema is built from
`web/src/content/`, so it is built from the whole repo, then uploaded.

**From GitHub:** [`.github/workflows/studio.yml`](../../.github/workflows/studio.yml) deploys it on
every push to `develop` that changes `studio/` or `web/src/content/`, after Studio's checks pass.
It also has a "Run workflow" button. In the repo's Settings → Secrets and variables → Actions, set:

| Kind | Name | Value |
|---|---|---|
| Secret | `SANITY_AUTH_TOKEN` | A token with the *Deploy Studio* permission (sanity.io/manage → API → Tokens) |
| Variable | `SANITY_STUDIO_PROJECT_ID` | Your project id |
| Variable | `SANITY_STUDIO_HOST` | The studio's name: `<name>.sanity.studio`. Must be free; created on the first deploy |
| Variable | `SANITY_STUDIO_DATASET` | Optional, `development` if not set |

**From your machine:** set `SANITY_STUDIO_HOST` in `studio/.env.local`, then `bun run deploy` in `studio`.

One Studio edits one dataset. For `production`, deploy from another branch to another host.

## Where the code is

| Part | File |
|---|---|
| Reading from the CMS (the only web code that knows which CMS is used) | [`web/src/sources/sanity.ts`](../../web/src/sources/sanity.ts) |
| What the site needs from any CMS, and which one is used | [`web/src/sources/cms.ts`](../../web/src/sources/cms.ts), [`web/src/sources/index.ts`](../../web/src/sources/index.ts) |
| CMS or code? | [`web/src/source.ts`](../../web/src/source.ts) |
| Studio schema, built from the widget definitions | [`studio/schemaTypes/`](../../studio/schemaTypes/) |
| Studio menu (pages in code, Pages, Header, Footer) | [`studio/sanity.config.ts`](../../studio/sanity.config.ts) |
| Reset command | [`studio/scripts/reset.ts`](../../studio/scripts/reset.ts) |

## Next

- [Editing in Studio](editing.md)
- [Resetting to the code](reset.md)
