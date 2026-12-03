# Studio

Sanity Studio for the site in `../web`. It edits:

- **Home**: its page head and widget list (add, remove, reorder, repeat).
- **Pages**: pages editors create, each with metadata (title, description), a URL and a widget list.
- **Header** and **Footer**: logo, links, button, tagline and copyright.

Home, Header and Footer exist once each and can't be created, copied or deleted. The fields come
from `web/src/content` (widget definitions, `header.ts`, `footer.ts`), so the schema follows the
code. There are no default values: a widget added in Studio starts empty.

```bash
bun run dev                         # Studio on http://localhost:3333, "development" dataset
SANITY_STUDIO_DATASET=production bun run dev
bun test                            # documents built from code read back as the content in code
```

## Reset to the content in code

`bun run reset` replaces documents in Sanity with their content in code, uploading images (URLs,
or paths in `web/public`) once:

```bash
bun run reset home                  # a draft of Home, to review and publish in Studio
bun run reset header footer --publish
bun run reset all --dry-run         # prints the documents, writes nothing
```

Pages created in Studio have no content in code, so `reset` doesn't touch them.
