# hellostreak-v2

A starter for Streak.js static sites with their content editable in a CMS. Pages and their content
are written in code; once the CMS has them, editors can change the content and the widgets on each
page, and create new pages. Bun workspaces:

| Folder | What it is |
|---|---|
| `web/` | The site (Streak.js). Pages and their content in code, read from the CMS when it has them. See [web/README.md](web/README.md). |
| `studio/` | The CMS, where editors change the pages in code, the header and footer, and create pages. See [studio/README.md](studio/README.md). |
| `docs/` | How to add widgets, field types and pages, change content, and work with the CMS. Start at [docs/README.md](docs/README.md). |

## Getting started

Requires [Bun](https://bun.sh).

```bash
bun install
bun run dev          # the site's dev server (web)
```

The site runs without a CMS: all content then comes from the code in `web/src/content/`.

To edit content in the CMS, set up your own Sanity project first
([Sanity setup](docs/sanity/README.md#set-up-your-project)), then:

```bash
bun run dev:studio   # the CMS on http://localhost:3333
```

To host a new site on Cloudflare, see [New project setup](docs/new-project.md).
