# Resetting to the code

`reset` replaces documents in the CMS with the [content in code](../page-content.md). It removes
what editors changed.

```bash
cd studio
bun run reset home                     # a draft of Home, to check and publish in Studio
bun run reset header footer --publish  # published straight away
bun run reset all                      # every page in code, the header and the footer
bun run reset all --dry-run            # shows the documents, writes nothing
```

- Without `--publish`, it writes drafts: publish them in Studio.
- Images and videos in code (URLs, or paths in `web/public`) are uploaded once, then reused.
- Pages made in Studio have no content in code, so `reset` doesn't touch them.
- It uses the dataset Studio uses. For production:

  ```bash
  SANITY_STUDIO_DATASET=production bun run reset all --publish
  ```

After a reset that changes a page's widgets, run `bun run sitemap` in `web`
(see [After publishing](editing.md#after-publishing)).
