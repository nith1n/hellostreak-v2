# hellostreak-v2

A Streak.js static site with its content editable in Sanity. Bun workspaces:

| Folder | What it is |
|---|---|
| `web/` | The site (Streak.js). Pages and their content in code, read from Sanity when it has them. See `web/README.md` and `web/CLAUDE.md`. |
| `studio/` | Sanity Studio, where editors change Home, the header and footer, and create pages. See `studio/README.md`. |

```bash
bun install
bun run dev          # the site's dev server (web)
bun run dev:studio   # Sanity Studio on http://localhost:3333
```
