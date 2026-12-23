# hellostreak-v2

A Streak.js static site. Pages and their content are written in code.

<!-- cms:sanity -->
Once the CMS has them, editors can change the content and the widgets on each page, and create new
pages.
<!-- /cms:sanity -->

<!-- starter -->
This repo is the starter new projects are made from. To make one, with only the CMS and email service
it uses ([more](create/README.md)):

```bash
bunx create-streakv2-app
```
<!-- /starter -->

| Folder | What it is |
|---|---|
| `web/` | The site (Streak.js). Pages and their content are in code. See [web/README.md](web/README.md). |
| `studio/` | The CMS, where editors change the pages in code, the header and footer, and create pages. See [studio/README.md](studio/README.md). <!-- cms:sanity --> |
| `docs/` | How to add widgets, field types and pages, change content, and set up a project. Start at [docs/README.md](docs/README.md). |

## Getting started

Requires [Bun](https://bun.sh).

```bash
bun install
bun run dev          # the site's dev server (web)
```

The site runs without a CMS: all content then comes from the code in `web/src/content/`.

<!-- cms:sanity -->
To edit content in the CMS, set up your own Sanity project first
([Sanity setup](docs/sanity/README.md#set-up-your-project)), then:

```bash
bun run dev:studio   # the CMS on http://localhost:3333
```
<!-- /cms:sanity -->

To host a new site on Cloudflare, see [New project setup](docs/new-project.md).
