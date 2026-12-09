# Studio

The CMS for the site in `../web`: the pages in code, pages editors create, the header and the footer.

First copy `.env.example` to `.env.local` and set your Sanity project id
(see [Sanity setup](../docs/sanity/README.md#set-up-your-project)).

```bash
bun run dev                         # Studio on http://localhost:3333, "development" dataset
bun run reset all --publish         # put every page, the header and footer back to their content in code
bun test
bun run build                       # → dist/, which GitHub deploys to Cloudflare Pages
```

See the docs:

- [Sanity setup](../docs/sanity/README.md) (and [deploying Studio](../docs/sanity/README.md#deploy-studio))
- [Editing in Studio](../docs/sanity/editing.md)
- [Resetting to the code](../docs/sanity/reset.md)
