# Resetting to the code

`reset` replaces documents in the CMS with the [content in code](../page-content.md). It removes
what editors changed.

```bash
cd studio
bun run reset home                     # a draft of Home, to check and publish in Studio
bun run reset header footer --publish  # published straight away
bun run reset strings --publish        # the UI strings
bun run reset site --publish           # the site settings
bun run reset all                      # every page in code, the header, the footer, the strings and the site settings
bun run reset all --dry-run            # shows the documents, writes nothing
bun run reset all --locale ar-ae       # only Arabic, from the code; the rest stays as it is
```

- It writes every locale, and a page's Locales from `definePage` (every locale by default). A value
  that is the same in every locale in code goes into each locale's input; one image or video for
  every locale goes into the default locale's, which the others use.
- With `--locale`, only that locale's values change, in the widgets code has too. The other
  locales, colours and other shared values, the widget list and widgets only Sanity has stay as
  editors left them, and the locale is ticked in Locales. The document must be in Sanity already.

- Without `--publish`, it writes drafts: publish them in Studio.
- Images and videos in code (URLs, or paths in `web/public`) are uploaded once, then reused.
- Pages made in Studio have no content in code, so `reset` doesn't touch them.
- It uses the dataset Studio uses. For production:

  ```bash
  SANITY_STUDIO_DATASET=production bun run reset all --publish
  ```

After a reset that changes a page's widgets, run `bun run sitemap` in `web`
(see [After publishing](editing.md#after-publishing)).
