# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

A Streak.js static site: its content is in code, and a CMS can override it.

<!-- starter -->
This repo is the starter new projects are made from, by the CLI in `create/` (`bun run create`, tests: `bun test create/`; guide: `create/README.md`): a project gets only the CMS and email service it
uses. What belongs to one of them (files, workspaces, IaC applications) is listed in `create/options.ts`: keep it up to date. Text about one of them is between markers, `cms:sanity`, `email:cloudflare` or `email:google` (`email` is any email service, `starter` is this repo only), written as a comment: an opening and a closing one (`/cms:sanity`) on their own lines, or one at the end of a single line (in a table, before the last `|`). None inside code fences, where they show. Prefer wording that is true for every project; wrap what isn't.
<!-- /starter -->

Bun workspaces:

- `web/` — the site (Streak.js / `streak-forge`). **Read [web/CLAUDE.md](web/CLAUDE.md) before touching widgets, handlers, layouts, Script blocks or the sitemap**; it holds the Streak rules. `web/.claude/skills/streak-forge` has deeper Streak context.
- `studio/` — Sanity Studio. Its schema is generated from `web/src/content/`. <!-- cms:sanity -->
- `docs/` — step-by-step guides (adding a widget, a field type, a page; localization, integrations, project setup). Keep them in step with code changes.

Use Bun for everything (`bun`, `bun test`, `bun run`, `bunx`, `bun install`); Bun loads `.env` files itself.

## Commands

From the root: `bun install`, `bun run dev` (site).
`bun run dev:studio` starts Studio on :3333. <!-- cms:sanity -->

In `web/`:

```bash
bun run dev                        # Tailwind watch + streak-forge dev server
bun run sitemap                    # regenerate streak.sitemap.json (build runs it too)
bun run build                      # sitemap + CSS + streak-forge pre-build → .prebuild/
bun run test-render                # render every page → out/<url>/<version>/raw-content.json
bun run validate && bun run lint && bun run typecheck && bun test   # checks before committing
bun test src/tests/listPage.test.ts          # one test file
bun test -t "part of a test name"            # tests by name
```

<!-- cms:sanity -->
In `studio/`:

```bash
bun run dev                        # Studio (dataset from SANITY_STUDIO_DATASET, default "development")
bunx tsc --noEmit && bun test      # what CI runs before deploying
bunx sanity schema validate
bun run reset home                 # write Home's content in code to Sanity as a draft
bun run reset all --publish        # every page in code + header + footer, published (--dry-run to preview)
bun run build                      # → studio/dist (what the Pages deploy uploads)
```
<!-- /cms:sanity -->

Env: `web/.env.local` (`CMS`, `SITE_URL`, the integrations); see `web/.env.example`. Without `CMS` (or with `CMS=none`) the site runs entirely from code.
Sanity: `SANITY_PROJECT_ID` and `SANITY_DATASET` in `web/.env.local`, `SANITY_STUDIO_PROJECT_ID` and `SANITY_STUDIO_DATASET` in `studio/.env.local`; Studio throws without a project id. <!-- cms:sanity -->

## Architecture

**Code is the single source of truth for structure; the CMS overrides content.**

- `web/src/content/widgets/*.ts` — each content widget's field definition (`defineWidget`), registered in `widgets/index.ts`. Widget components in `web/src/widgets/` type their props with `WidgetData<typeof definition>`.
- `web/src/content/locales.ts` — the locales and the default one; `localePath`, `dirOf`, `htmlLang`. Guide: `docs/localization.md`.
- Content in code is translated per field: text, image, video and a link's label take `{ "en-ae": …, "ar-ae": … }` or one value for every locale (`Content<F>` in `defineWidget.ts`; `localized` on a field overrides). `content/localize.ts` picks one locale's values (an image/video missing in a locale is the default locale's); `source.ts` and `siteCommon` apply it, so widgets get plain values (`Data<F>`). `definePage(…, { locales })` limits the locales a page is built in (default: all).
- Translations in Sanity: a translated field is `{en_ae, ar_ae}` (`localeKey`; Studio's `schemaTypes/localeFields.ts`), read into `{ "en-ae", "ar-ae" }` by `sources/sanity.ts`; pages have a `locales` field (the `Cms` interface returns it; it replaces `definePage`'s once published), the header/footer don't. `reset` writes every locale; `--locale <code>` merges one locale into the existing document (`mergeLocale` in `studio/scripts/pageDocument.ts`). <!-- cms:sanity -->
- `props.common.alternates` (from `siteCommon`, with the site's pages from `CommonHandler`) is the page in each of its locales: HelloNav's language switcher, and PageHead's canonical/hreflang links, which need `SITE_URL` (absolute URLs; none without it). Guide: `docs/localization.md`.
- Links: `link` and `url` fields hold default-locale paths; `content/localizeLinks.ts` (applied in `ListPageHandler` and `siteCommon`, with the site's pages from `CommonHandler`) points those to a page of the site in the page's locale. Page links written in a widget use `localePath(props.common.locale, …)`.
- `web/src/content/pages/*.ts` — pages with content in code (`definePage`, widgets in order by name; `use()` for a second copy of a widget). Listed in `pages/index.ts`, whose key is also the page's document id in the CMS; URLs in `pages/urls.ts` (`PAGE_URLS`, a test keeps them in step).
- `web/src/content/header.ts`, `footer.ts` — their field definitions and content. `CommonHandler` passes them to every page; `HelloNav`/`HelloFooter` read `props.common`.
- `web/src/content/strings.ts` — UI strings (labels, screen-reader text, hints widgets show themselves), translated, passed the same way as `props.common.strings` (`fill` for `{placeholders}`). Numbers, dates and prices: `web/src/lib/format.ts` (Intl). Guide: `docs/localization.md`.
- `web/src/content/site.ts` — Site settings (business name, contacts, `locations` with a `key`, name, address and lat/lng, socials), passed as `props.common.site`; widgets pick a location with `findLocation(site, key)` (`web/src/lib/site.ts`; warns on an unknown key). Its WhatsApp button fields switch on `WhatsAppButton`, which the layout and sitemap put on every page like `CookieConsent`. The layout turns it into schema.org JSON-LD in the head (`lib/structuredData.ts`; it reads the site settings itself with `getSite`). `web/src/integrations/config.ts` is the only code reading integration env values (`GOOGLE_MAPS_API_KEY`, `TURNSTILE_SITE_KEY`, `FORM_PROVIDER`…), passed as `props.common.integrations`: public values only, all optional, half-configured is an error. Guide: `docs/integrations.md`.
- Cookie consent (`COOKIE_CONSENT`, on by default): the `CookieConsent` widget is placed by the layout and sitemap like the nav and footer; the `consent` cookie, categories and event are in `web/src/integrations/consent.ts`. A widget loading a third party (map, video, analytics) waits for its category in its Script, as `MapEmbed` and `VideoEmbed` do. The layout sets Google Consent Mode v2 defaults in the head.
- Forms: `ContactForm` posts its answers as JSON to the target of the adapter named by `FORM_PROVIDER` in `web/src/integrations/forms.ts` (`FORM_ADAPTERS`: `worker`, the project's Cloudflare Worker at `FORM_ENDPOINT`, which holds the secrets; without `FORM_PROVIDER` the form is shown but can't send). A hidden honeypot field; Turnstile with `TURNSTILE_SITE_KEY`, counted as necessary. Guide: `docs/integrations.md`.
- A CMS's schema is built from `web/src/content/` too, so it must not import React, streak-forge or anything CMS-specific.

**Where content comes from**: `web/src/source.ts` decides per document: the CMS selected by the `CMS` env value (its name in `cmses`, or `none`/unset for code only) if it has the document published, else code (with a console warning). It asks `getCms()` (`web/src/sources/index.ts`) for the configured CMS, which provides the `Cms` interface in `web/src/sources/cms.ts`; a CMS's own file there (`sources/<cms>.ts`) is the only web code that knows about it. To add a CMS, add a file providing `Cms` and add it to `cmses` in `sources/registry.ts`; `CMS=<name>` selects it. An unknown name, or a selected CMS missing its env values, is an error. Only published content is read.

**Rendering**: every page in `web/streak.sitemap.json` uses `ListPageHandler` + `ListPageLayout`. The sitemap has one entry per page per locale (`web/src/content/locales.ts`; the default locale's URLs have no prefix, others start with the locale, `/ar-ae/about`, and their renderIds end with it). The entry's metadata names the page (`pageName`), its `locale` (sets `<html lang dir>`, passed to widgets as `props.common.locale`) and its widget slots; the layout can only place widgets the sitemap was generated with, so after a page's widget list changes (in code or the CMS), run `bun run sitemap`. Pages created in the CMS get renderIds starting `page-`; before committing the sitemap run `CMS=none bun run sitemap` so dataset-only pages stay out of git.

**Studio** (`studio/schemaTypes/`): `widgets.ts` turns each widget definition into a Sanity object type; `fieldTypes.ts` maps each field type to its Sanity field (typecheck fails until every type in `Values` in `defineWidget.ts` has an entry); `codePages.ts` makes one singleton document type per page in code; `page.ts` is editor-created pages; `headerFooter.ts` the header, footer, Site strings and Site settings singletons. `sanity.config.ts` locks singletons (no duplicate/delete/unpublish). There are no default values in Sanity. <!-- cms:sanity -->

**Field types that the CMS stores differently from code** (image, video: uploaded assets in Sanity, URLs/`public/` paths in code; translated fields: `{en_ae, ar_ae}` in Sanity, `{ "en-ae", "ar-ae" }` in code) need conversion in two places: reading in `web/src/sources/sanity.ts` (`toValue`) and writing for reset in `studio/scripts/pageDocument.ts` (`toValue`). <!-- cms:sanity -->

**Widgets can repeat on a page**: build every DOM id, Script id and Dynamic id from `props?.data?.idSuffix ?? ""`. Show nothing for an empty optional field, not fallback text.

## CI

`ci.yml` runs on every pull request, with no secrets: the checks of each part of the repo, a check that `web/streak.sitemap.json` matches `CMS=none bun run sitemap`, and Lighthouse (`bun run lighthouse`, thresholds in `web/lighthouserc.json`) on every page of the dev server, its scores in the run's summary and one report per page (`web/lighthouse-reports/`) a run artifact.

The other workflows are run by hand (`workflow_dispatch`) and pick an environment (dev/qa/prod).

- `cd-streak-release.yml` (tag and release name, no environment) checks and builds `web/` with `CMS=none`, and attaches `.prebuild/` as `build-output.zip` to a new GitHub Release. Nexus, the DevOps team's platform that runs streak-forge's render step, takes the zip from the release, renders the pages and puts them in the environment's R2 bucket; the handlers read the CMS env values there, at render time.
- `cd-sanity-pages.yml` builds Studio and deploys `studio/dist` to that environment's Cloudflare Pages project, with values from the GitHub Environment. <!-- cms:sanity -->
- `lighthouse.yml` runs `bun run lighthouse` on the environment's deployed pages, at `SITE_URL` from the GitHub Environment (`extra_variables` in `.github/iac-config.json`). Run it from the deployed release tag so the sitemap's pages are the deployed ones; scores go to the run's summary.
- `iac-cf-*.yml` (onboard, create, destroy, offboard) come from the DevOps team's `streakjs-common-infra`: they check it out at `releases/2.4.0` and run its Terraform against `.github/iac-config.json`. Onboard turns that file's `extra_variables` and `extra_secret_vars` into GitHub variables and placeholder secrets. Keep them in step with that repo rather than editing them freely. Guide: `.github/IAC-README.md` (the DevOps team's README, as shipped); per-project steps: `docs/new-project.md`.
- `iac-sanity-*.yml` (create, destroy: the Sanity project, the environment's dataset, CORS origins) come from there too, with the same rules. <!-- cms:sanity -->

`.github/iac-config.json` is a template: placeholders, plus example applications each project deletes if unused.

## Style

- `web/`: double quotes, semicolons, ESLint with custom Streak rules (`web/eslint.config.js`).
- `studio/`: Prettier — no semicolons, single quotes, no bracket spacing, width 100. <!-- cms:sanity -->
- Commit messages: a single conventional-commit line (`feat:`, `fix:`, `refactor:`, `chore:`, `ci:`).
