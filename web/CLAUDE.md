# CLAUDE.md — hello-streak-app

This project is a **Streak.js** static site application. Read this file in full before making changes.

---

## Project overview

A reference "Hello World" app built with **Streak.js** (`streak-forge`), a React-based static site
generator that pre-renders every page to plain HTML at build time. No React or framework JS ships
to the browser by default.

| Concern | Tool |
|---|---|
| Runtime / package manager | **Bun** |
| Styling | **TailwindCSS v4** (compiled → `public/styles/tailwind.css`) |
| Language | **TypeScript** strict mode |
| Linting | **ESLint 9** flat config + inline Streak plugin (`eslint.config.js`) |
| Testing | **bun:test** (Jest-compatible, zero extra packages) |
| Validation | `bun run validate` → `src/scripts/streak-validate.ts` |

---

## Essential commands

```bash
# Development
bun run dev           # parallel: Tailwind watch + streak-forge dev server
bun run dev:streak    # streak-forge dev only
bun run css-dev       # Tailwind watch only

# Build
bun run sitemap       # write the pages in code (Home, Contact) and the pages made in the CMS into streak.sitemap.json
bun run build         # sitemap + css-build + streak-forge pre-build  →  .prebuild/
bun run test-render   # render every page in the sitemap  →  out/<url>/<version>/raw-content.json

# Preview  (serves public/, then out/, on http://localhost:8000)
bun run start

# Validation — run these before every build
bun run validate      # structural: sitemap ↔ file system consistency
bun run lint          # ESLint + custom Streak rules
bun run lint:fix      # ESLint auto-fix
bun run typecheck     # tsc --noEmit (no emit, type errors only)

# Testing
bun test              # run all tests once
bun test --watch      # watch mode
```

---

## Architecture

```
streak.sitemap.json              ← single source of truth for all pages
        │
        ├── dataHandler ──►  src/handlers/*.ts      async fn → data object
        ├── rootLayout  ──►  src/layouts/*.tsx       full <html> + WidgetPlaceholder slots
        └── widgets[]   ──►  src/widgets/*.tsx       stateless React; receive props.data
```

`bun run build` bundles the app into `.prebuild/` for streak-forge's render step; `bun run test-render`
runs that step locally and writes each page to `out/<url>/<version>/raw-content.json`.

**Nothing renders at runtime.** The browser receives finished HTML.

---

## Key files

| File | Purpose |
|---|---|
| `streak.sitemap.json` | Page registry. Pages in code are written here by hand; `bun run sitemap` writes the pages with content in code and the pages made in the CMS |
| `src/handlers/ListPageHandler.ts` | Data for every page: the pages in code (`/`, `/contact`) and pages made in the CMS: page head and widget list from `src/source.ts` |
| `src/layouts/ListPageLayout.tsx` | Layout for every page: the pages in code and pages made in the CMS: places the widget list from the sitemap's metadata |
| `src/content/` | Widget field definitions (`widgets/`), page content in code (`pages/`: `home.ts`, `contact.ts`), the list of those pages (`pages/index.ts`) and their URLs (`pages/urls.ts`), the header and footer (`header.ts`, `footer.ts`) and the UI strings (`strings.ts`) |
| `src/source.ts`, `src/sources/` | Where content comes from: the CMS selected by `CMS` if it has the content published, else code. `sources/cms.ts` is what any CMS provides, `sources/registry.ts` lists every CMS, `sources/index.ts` picks one by `CMS`; each CMS has its own file there |
| `src/scripts/generate-sitemap.ts` | `bun run sitemap`: writes the pages in code and the pages made in the CMS into `streak.sitemap.json`, one entry per locale |
| `src/content/locales.ts` | The locales and the default one. The default locale's URLs have no prefix (`/contact`), the others start with the locale (`/ar-ae/contact`); see `../docs/localization.md` |
| `src/widgets/*.tsx` | Individual page sections (stateless React) |
| `src/scripts/streak-validate.ts` | Structural validator (`bun run validate`) |
| `eslint.config.js` | ESLint 9 flat config + inline Streak-specific rules |
| `public/styles/tailwind.css` | Compiled CSS — gitignored, regenerated on every build |

---

## Content and the CMS

Step-by-step guides are in [`../docs/`](../docs/README.md).

- Each content widget has a definition in `src/content/widgets/` (its fields). A CMS's schema
  is generated from it, so add a definition whenever you add a content widget, and type the
  widget's props with `WidgetData<typeof definition>`.
- `src/content/pages/home.ts` is the home page's content in code: the initial content and widget order.
  Every page with content in code (Home, Contact) is listed in `src/content/pages/index.ts`, with its URL
  in `PAGE_URLS` (`src/content/pages/urls.ts`); its name there is its
  document id in the CMS.
- The header and footer content is in code in `src/content/header.ts` and `src/content/footer.ts`.
  `CommonHandler` passes it to every page, and HelloNav and HelloFooter read it from `props.common`.
- Images and videos in code can be URLs or paths in `public/`.
  <!-- cms:sanity -->
- To put pages, the header or the footer in Sanity back to their content in code, run in `studio`:
  `bun run reset home` (writes drafts), `bun run reset header footer --publish`, or `bun run reset all`.
  It replaces what editors changed.
  <!-- /cms:sanity -->
- Only a CMS's own file in `src/sources/` knows about it. `CMS` in `.env.local` picks the CMS (see
  `.env.example`), or `none` (the default) so everything comes from code. An unknown name, or a
  selected CMS missing its values, is an error.
- `CMS=sanity` needs `SANITY_PROJECT_ID` and `SANITY_DATASET`. <!-- cms:sanity -->
- Each page's widgets are a list in the CMS: editors add, remove and reorder them. Once a page is
  published, the CMS's list decides what is on the page. There are no default values in the CMS.
- Editors can also create pages in the CMS: metadata, a URL and a widget list, like
  Home. They have no content in code, and can't use the URLs in `src/content/pages/urls.ts` (keep it
  in step with the pages in code; a test checks it). Their sitemap entries have renderIds starting
  with `page-`. Before committing, run `CMS=none bun run sitemap` so pages that exist only
  in one dataset stay out of git.
- Every page is built once per locale (`src/content/locales.ts`). The sitemap entry's
  `metadata.locale` sets `<html lang dir>` in the layout and reaches widgets as `props.common.locale`.
  Default-locale entries keep their renderIds; the others end with the locale (`homeRenderId-ar-ae`).
- Content in code is translated per field: text, images, videos and a link's label take
  `{ "en-ae": …, "ar-ae": … }` or one value for every locale; `localized` on a field overrides
  that. Widgets get the page's locale's values (`src/content/localize.ts` picks them in
  `source.ts` and `siteCommon`). `definePage(…, { locales })` limits the locales a page is in;
  once the page is published in the CMS, its Locales field decides.
- `sources/sanity.ts` reads a translated field (`{ en_ae, ar_ae }` in Sanity) as `{ "en-ae", "ar-ae" }`. <!-- cms:sanity -->
- Links in content are `link` or `url` fields, written in the default locale (`/contact`); the
  handlers point them at the page's locale (`/ar-ae/contact`, `src/content/localizeLinks.ts`). A page
  link written in a widget itself uses `localePath(props?.common?.locale ?? DEFAULT_LOCALE, "/…")`.
- The business's details are in `src/content/site.ts` (the site settings): widgets read
  `props?.common?.site` and pick a location with `findLocation(site, props?.data?.location)` from
  `src/lib/site.ts`. Third-party keys come only from `src/integrations/config.ts`, as
  `props?.common?.integrations`. See `../docs/integrations.md`.
- A widget that loads a third party (a map, a video, analytics) waits for the visitor's consent
  while `props?.common?.integrations?.consent?.banner` is on: its Script reads the `consent`
  cookie and listens for the `streak:consent` event (`src/integrations/consent.ts`; see MapEmbed).
- Text a widget shows itself (labels, screen-reader text, hints) goes in `src/content/strings.ts`,
  with every locale's value; widgets read `props?.common?.strings` (`fill` puts in `{count}`), a
  Script gets them through `options`. Format numbers, dates and prices with `src/lib/format.ts`;
  in a Script, pass `htmlLang(locale)` and use `Intl`. `LOCALE_LABELS` in `locales.ts` renames
  a locale in the switcher.
- `props.common.alternates` lists the page in each of its locales (`{ locale, label, href, current }`):
  HelloNav renders it as the language switcher, PageHead as canonical and hreflang links. Those
  need `SITE_URL` (the site's address); without it PageHead leaves them out.
- After pages or their widgets change, run `bun run sitemap` (`bun run build` runs it). It adds
  published pages and removes ones that are gone. The dev server picks up the new sitemap; until
  then the handler warns that the widgets have changed.
- A widget can be on a page more than once: build every DOM id, Script id and Dynamic id from
  `props?.data?.idSuffix ?? ""` (empty for the first use), and pass it to Scripts via `options`.
- Show nothing for an empty optional field instead of a fallback text.

---

## Streak.js rules — always follow these

### Widgets (`src/widgets/*.tsx`)

- Props type: `{ data?: YourType }` — `data` is always optional
- **Always** use optional chaining: `props?.data?.field ?? defaultValue`
  Never: `props.data.field` (data is undefined when handler omits that key)
- Must have `export default` — Streak imports by default export
- **No React hooks** (`useState`, `useEffect`, `useRef`, etc.) — widgets are stateless at runtime
- Filename (no extension) must exactly match `type` in sitemap **and** `type` in `WidgetPlaceholder`

### Data handlers (`src/handlers/*.ts`)

- Must be `export default` async function returning `{ status: 200, WidgetId: data, ... }`
- Each key in the return object maps to a widget `id` in the sitemap
- Filename (no extension) must match `dataHandler` in sitemap
- Runs **once at build time** — any async operation is allowed (API calls, file reads, DB queries)

### Layouts (`src/layouts/*.tsx`)

- Must render a complete `<html>` document (not a fragment)
- Every widget in `sitemap.widgets[]` must have a matching `<WidgetPlaceholder id="..." type="..." />`
- `id` and `type` on `WidgetPlaceholder` must exactly match sitemap entries
- Filename (no extension) must match `rootLayout` in sitemap

### Script component (client interactivity)

- **Never write a plain `<script>` in a widget** (JSON-LD, an inline snippet): Streak takes every
  `<script>` out of a widget's HTML, moving one with an id to the end of the body as JavaScript
  (its `type` is lost) and dropping one without. Use `Script` for browser code; put anything else
  in the layout's `<head>`, as `ListPageLayout` does with the JSON-LD and Consent Mode defaults.

- `options` prop is the **only bridge** from server values to browser code
  The function is serialized via `.toString()` — it cannot close over widget-scope variables.

  ```tsx
  // WRONG — variable vanishes after serialization
  const color = props?.data?.color ?? "#fff";
  <Script id="x">{() => { el.style.color = color; }}</Script>

  // CORRECT — pass everything through options
  const color = props?.data?.color ?? "#fff";
  <Script id="x" options={{ color }}>
    {(gDom: any, options: any) => { el.style.color = options.color; }}
  </Script>
  ```

- Children signature must be `(gDom: any, options: any) => void`
- No `import` statements inside Script — runs in a plain browser context
- `gDom` is `window` extended with: `loadPackage`, `loadDynamicComponent`, `onVisible`,
  `stall`, `debounce`, `geById`, `setCookie`, `getCookie`, `ftr`, `addResourceToBody`

### Dynamic component (deferred content)

- Content in `<Dynamic id="panel-id">` is **removed** from initial HTML
- Inject it with `gDom.loadDynamicComponent("panel-id", callback)` on user interaction
- Set `style={{ opacity: 0 }}` on injected content, fade in via `requestAnimationFrame` in the callback

### loadPackage (third-party JS via Web Worker)

- Place the file at `public/assets/js/yourlib.js` — **commit it to git** (not gitignored)
- Load from Script: `gDom.loadPackage("js/yourlib.js").then(() => { const lib = (gDom as any).LibGlobal; })`
- Path is relative to `/assets/` — `"js/yourlib.js"` → fetches `/assets/js/yourlib.js`

### Sitemap rules

- `renderId` must be **globally unique** across the entire sitemap
- `widgets[].id` → matches handler return key **and** `WidgetPlaceholder id`
- `widgets[].type` → matches widget filename **and** `WidgetPlaceholder type`
- `loadingStrategy: "lazy"` — JS loads after DOMContentLoaded; HTML is still present initially

---

## Validation workflow

After any structural change (new widget / layout / handler / sitemap entry), run **all three**:

```bash
bun run validate   # sitemap ↔ file system: missing files, duplicate renderIds, missing WidgetPlaceholders
bun run lint       # code-level Streak violations: hooks in widgets, missing default exports, unsafe data access
bun run typecheck  # TypeScript errors
```

All three must pass clean before `bun run build`.

---

## Common mistakes reference

| Mistake | Correct pattern |
|---|---|
| `props.data.field` | `props?.data?.field ?? default` |
| Closing over widget variables in Script | Pass via `options={{ value }}` |
| `useState` / `useEffect` in a widget | Widgets are stateless — use `Script` for client logic |
| Missing `export default` | Every widget, layout, and handler must `export default` |
| Referencing an image in handler that doesn't exist in `public/` | Add the file or remove the reference |
| Duplicate `renderId` in sitemap | Each page must have a unique `renderId` |
| Widget in sitemap but no `WidgetPlaceholder` in layout | Add the placeholder to the layout |
| `public/assets/js/*.js` in `.gitignore` | These files must be committed — they are static assets |

---

## Testing conventions

- Tests live in `src/tests/`
- Test handlers: call the handler directly, assert on return shape and data integrity
- Test widgets: extract pure logic (formatters, validators, defaults) into helpers and test those
- No DOM tests — widgets produce static HTML; test handler data integrity instead
- Test file naming: `*.test.ts` or `*.test.tsx`

---

## Code style

- Prefer `const` over `let`; never `var`
- Use `===` not `==`
- `console.log` is not allowed in production code (`console.info` / `console.error` / `console.warn` are OK)
- `any` is allowed only inside `Script` children (`gDom: any`, `options: any`) — everywhere else prefer explicit types
- No unused variables — prefix intentionally unused params with `_`
- Imports: use `type` imports where possible (`import type { Foo } from "..."`)
