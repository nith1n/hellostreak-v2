# Editing in Studio

Start Studio first (see [Sanity setup](README.md#run-studio)).

## Home and the other pages in code

Change the page head and the widgets: add, remove, drag to reorder, or add the same widget twice.
Once Home is published, its widget list decides what is on the page.

## Creating a page

1. **Pages** → **+** (new page).
2. Fill in:
   - **Metadata**: title and description, for the browser tab and search engines.
   - **URL**: such as `pricing` or `blog/first-post` (lowercase, words joined by `-`). It can't be
     `/`, `contact`, `docs` or `about`, which are pages in code.
   - **Widgets**: the page's sections.
3. **Publish**.

To remove a page, unpublish or delete it.

## Header and footer

Edit and publish. They are on every page.

## After publishing

The site's pages are set at build time, so a new page, or a change to a page's widgets, needs the
sitemap updated:

```bash
cd web
bun run sitemap      # bun run build runs it too
```

A change to a field's value doesn't need this.

Before committing `web/streak.sitemap.json`, run it without the CMS, so pages made in Studio
don't go into git:

```bash
SANITY_PROJECT_ID= bun run sitemap
```

## Something wrong?

[Reset it to the code](reset.md).
