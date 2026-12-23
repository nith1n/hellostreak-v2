# Sanity setup

The CMS (Sanity) lets editors change the site's content. The site works without it: everything then comes
from the [content in code](../page-content.md).

## What editors can change

| In Studio | What |
|---|---|
| Home, Contact | The pages in code: title, description and their widgets |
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

Studio is hosted on Cloudflare Pages, one Pages project per environment (dev, qa, prod), each
editing its own dataset. Its schema is built from `web/src/content/`, so it is built from the whole
repo, then uploaded.

[`.github/workflows/cd-sanity-pages.yml`](../../.github/workflows/cd-sanity-pages.yml)
(**Actions → CD: CMS Deploy → Run workflow**, then pick the environment) checks Studio, builds it
with that environment's project id and dataset, and uploads `studio/dist` to its Pages project.

It reads these from the GitHub Environment. Onboarding sets the variables from `extra_variables`
in [`.github/iac-config.json`](../../.github/iac-config.json):

| Kind | Name | Value |
|---|---|---|
| Secret | `CF_API_TOKEN` | The Cloudflare token (see [Infrastructure](../../.github/IAC-README.md)) |
| Variable | `SANITY_STUDIO_PROJECT_ID` | Your project id |
| Variable | `SANITY_STUDIO_DATASET` | The environment's dataset |
| Variable | `CF_ACCOUNT_ID` | Your Cloudflare account id |
| Variable | `CF_PAGES_WEB_CMS_NAME` | The Pages project: the `cms-sanity` application's `pages_name` |
| Variable | `CF_PAGES_PROD_BRANCH` | Its `pages_prod_branch`; deploying to it makes a production deploy |

Studio's address must be a CORS origin in Sanity, with credentials allowed, or editors can't log
in. **IaC: Sanity Create** adds the ones in the `sanity-cms` application's `cors_origins` in
`.github/iac-config.json`: add `https://<pages_name>.pages.dev` there too if editors use it.

Setting up a new project: see [New project setup](../new-project.md).

## Where the code is

| Part | File |
|---|---|
| Reading from the CMS (the only web code that knows which CMS is used) | [`web/src/sources/sanity.ts`](../../web/src/sources/sanity.ts) |
| What the site needs from any CMS, and which one is used | [`web/src/sources/cms.ts`](../../web/src/sources/cms.ts), [`web/src/sources/registry.ts`](../../web/src/sources/registry.ts), [`web/src/sources/index.ts`](../../web/src/sources/index.ts) |
| CMS or code? | [`web/src/source.ts`](../../web/src/source.ts) |
| Studio schema, built from the widget definitions | [`studio/schemaTypes/`](../../studio/schemaTypes/) |
| Studio menu (pages in code, Pages, Header, Footer) | [`studio/sanity.config.ts`](../../studio/sanity.config.ts) |
| Reset command | [`studio/scripts/reset.ts`](../../studio/scripts/reset.ts) |

## Next

- [Editing in Studio](editing.md)
- [Resetting to the code](reset.md)
