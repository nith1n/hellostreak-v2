# hellostreak-v2

A Streak.js static site with its content editable in a CMS. Bun workspaces:

| Folder | What it is |
|---|---|
| `web/` | The site (Streak.js). Pages and their content in code, read from the CMS when it has them. See [web/README.md](web/README.md). |
| `studio/` | The CMS, where editors change Home, the header and footer, and create pages. See [studio/README.md](studio/README.md). |
| `docs/` | How to add widgets and field types, change content, and work with the CMS. Start at [docs/README.md](docs/README.md). |

```bash
bun install
bun run dev          # the site's dev server (web)
bun run dev:studio   # the CMS on http://localhost:3333
```
