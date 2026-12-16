# Editing in Studio

Start Studio first (see [Sanity setup](README.md#run-studio)).

## Translations

Every text, image and video has an input per locale, one under the other ("English (United Arab
Emirates)", "Arabic (United Arab Emirates)"); a link has a label per locale and one link. Colours,
numbers and other settings have one input for every locale.

- **Locales** (at the top of each page): the page is built in the ticked locales only. Unticking
  Arabic takes the page out of `/ar-ae` at the next build.
- A required field must be filled in each ticked locale.
- An image or video left empty in a locale uses the default locale's: upload one only where it
  differs, such as a banner with text in it.
- Text left empty in a locale shows nothing there.
- The header, footer, Site strings and Site settings have no Locales: they are in every locale.

## Home and the other pages in code

Change the page head and the widgets: add, remove, drag to reorder, or add the same widget twice.
Once Home is published, its widget list decides what is on the page.

## Creating a page

1. **Pages** → **+** (new page).
2. Fill in:
   - **Locales**: the locales the page is built in.
   - **Metadata**: title and description in each locale, for the browser tab and search engines.
   - **URL**: such as `pricing` or `blog/first-post` (lowercase, words joined by `-`), the same in
     every locale (`/pricing`, `/ar-ae/pricing`). It can't be `/` or `contact`,
     which are pages in code, or start with a locale (`ar-ae/…`).
   - **Widgets**: the page's sections.
3. **Publish**.

To remove a page, unpublish or delete it.

## Header, footer and Site strings

Edit and publish. They are on every page. Site strings are the labels and hints widgets show,
such as the menu button's text for screen readers; `{count}` in one becomes a number. A Site
string left empty uses the text in code. See
[UI strings](../localization.md#ui-strings).

## Site settings

The business behind the site: its name, email, phone, WhatsApp number, locations and
social links. Widgets such as a map read them from here, so they are entered once.

- Each location has a **Key**, such as `dubai-office`: widgets name the location by it. Changing a
  key breaks the widgets that use it; the build warns about a key no location has.
- **Lat** and **Lng**: right-click the place in Google Maps; the first numbers it shows.
- A location's own **Phone**, **WhatsApp** and **Email** replace the site's for that location;
  leave them empty to use the site's.
- Search engines get the name, locations and contacts from here too.
- **Privacy policy**: the page (`/privacy`) or address linked from the footer and the cookie
  banner. Empty: no link.
- The **Map embed** widget shows one of these locations: give it the location's key, or leave it
  empty for the first location. The **Locations** widget shows a card per location: give it keys,
  in order, or leave it empty for every location.
- **WhatsApp button**: on, a round WhatsApp button sits in the bottom corner of every page.
  **WhatsApp message** is typed in the chat it opens, for the visitor to send (per language;
  empty: none). **WhatsApp location** is a location's key to use its WhatsApp number; empty: the
  site's number, else the first location's. Without a number there is no button.

See [Integrations](../integrations.md).

## After publishing

The site's pages are set at build time, so a new page, a change to a page's widgets or to its
Locales needs the sitemap updated:

```bash
cd web
bun run sitemap      # bun run build runs it too
```

A change to a field's value doesn't need this.

Before committing `web/streak.sitemap.json`, run it without the CMS, so pages made in Studio
don't go into git:

```bash
CMS=none bun run sitemap
```

## Something wrong?

[Reset it to the code](reset.md).
