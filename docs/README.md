# Docs

How the site is built, and how to change it.

## The basics

The site is in `web/`.

<!-- cms:sanity -->
The CMS, where editors change content, is in `studio/`.
<!-- /cms:sanity -->

- **Static site**: the site uses Streak.js. Every page is rendered to plain HTML at build time;
  nothing renders in the browser.
- **Widgets**: a page is made of widgets, such as a banner, a feature list or a quote. Each is a
  React component in `web/src/widgets/`.
- **Definitions**: a widget with content has a definition in `web/src/content/widgets/` listing its
  fields (a heading, an image, a list of items…). A CMS builds its forms from these, so the code
  and the CMS always match.
- **Content in code**: pages (Home, Contact), the header and the footer have their content in
  `web/src/content/`.
  It's the starting content, and the site uses it when no CMS is connected.
  <!-- cms:sanity -->
- **The CMS**: once content is published in the CMS, the site uses it instead of the code. Editors
  can change the pages' widgets, the header and footer, and create new pages. A reset puts the CMS back
  to the content in code.
  <!-- /cms:sanity -->
- **Sitemap**: `web/streak.sitemap.json` lists every page and its widgets, once per locale.
  `bun run sitemap` updates it.
- **Locales**: listed in `web/src/content/locales.ts`; the default locale's URLs have no prefix,
  the others start with the locale (`/ar-ae/contact`). See [Localization](localization.md).

## Guides

| Guide | When |
|---|---|
| [Adding a widget](adding-a-widget.md) | A new section for pages |
| [Adding a field type](adding-a-field-type.md) | A field that isn't `string`, `text`, `image`… yet |
| [Localization](localization.md) | Locales, their URLs and sitemap entries |
| [Page content in code](page-content.md) | Adding a page, or changing a page, the header or the footer in code |
| [Integrations](integrations.md) | Site settings (contacts, locations), cookie consent and the third-party services widgets use: maps, videos, WhatsApp, forms, captcha |

<!-- cms:sanity -->
## Sanity

| Guide | When |
|---|---|
| [Sanity setup](sanity/README.md) | Connecting the site and running Studio |
| [Editing in Studio](sanity/editing.md) | Changing Home, creating pages, the header and footer |
| [Resetting to the code](sanity/reset.md) | Putting Sanity back to the content in code |
<!-- /cms:sanity -->

## Hosting

| Guide | When |
|---|---|
| [New project setup](new-project.md) | Setting up a new site's GitHub repo, hosting and services, once per project |
| [Infrastructure](../.github/IAC-README.md) | The Cloudflare token, `iac-config.json` fields, and the onboard/create/destroy workflows |
| [The contact form Worker](contact-worker.md) | Where the contact form's messages go: the Worker that checks and emails them, and its settings <!-- email --> |

## More

- [web/README.md](../web/README.md): commands, project structure and how Streak.js works.
- [web/CLAUDE.md](../web/CLAUDE.md): the rules widgets, handlers and layouts must follow.
