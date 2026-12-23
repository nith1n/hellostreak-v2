# Integrations

The starter comes with the wiring for the services sites often need. A project gives each one its
own values, and the widgets that use it work. A widget whose service isn't set up falls back to a
version without it, or shows nothing.

There are two kinds of settings:

| What | Where | Who |
|---|---|---|
| The business: name, contacts, locations, social links | **Site settings**: `web/src/content/site.ts`, then the Site settings document in Studio | Editors |
| The services' keys: Google Maps, the form provider, Turnstile | Env values (`web/.env.local`, and where Nexus renders the pages) | Developers |

## Site settings

`web/src/content/site.ts` has its fields and the starter's example content; replace the content
with the project's own, then put it in Sanity with `bun run reset site --publish` (in `studio`).
From then on editors change it in Studio: see [Editing in Studio](sanity/editing.md#site-settings).

Widgets read it as `props.common.site`, in the page's locale (the address and names are
translated; phone numbers and coordinates are the same in every locale). A widget that shows
a location has a field naming it by its key, and finds it with `findLocation` from
`web/src/lib/site.ts`:

```tsx
import { findLocation, phoneOf } from "../lib/site";

const site = props?.common?.site;
const location = findLocation(site, props?.data?.location); // empty: the first location
if (!location) return null;
const phone = phoneOf(site, location); // the location's, else the site's
```

A key that no location has warns at render time and gives `undefined`, so the widget shows nothing.
`CommonHandler` also warns about mistakes in the site settings: two locations with one key, a key
with capitals or spaces, or coordinates out of range.

The layout turns the site settings into [schema.org](https://schema.org) structured data (an
Organization and a LocalBusiness per location), so search engines can show the address and
phone. It needs only the business's name; with `SITE_URL` it also has the site's address. It is in
the layout, not in PageHead, because Streak takes `<script>` elements out of a widget's HTML; the
layout reads the site settings itself (`getSite` in `web/src/source.ts`).

## Map and locations

Two widgets show the Site settings' locations; the Contact page has both. Editors add them to any
page in Studio.

**Map embed** (`MapEmbed`): a Google map of one location.

| Field | |
|---|---|
| Heading | Optional |
| Location | A location's key; empty: the first location |
| Zoom | 1 (the world) to 21 (a building); 15 by default |

It is an iframe the browser loads only when it nears the screen. With the cookie banner on, it
waits for the visitor to allow maps and videos: until then it shows a **Load map** button, which
loads it and records that choice (see [Cookie consent](#cookie-consent)). Without `GOOGLE_MAPS_API_KEY` it is Google's keyless embed; with one, the
[Maps Embed API](https://developers.google.com/maps/documentation/embed/get-started), which is free
with no usage limit. The keyless embed is not an API Google documents, so it could change: set a
key for a site in production. Turn on the Maps Embed API for the key and restrict the key to the
site's domains: it is in the pages' HTML. Labels on the map are in the page's language. A "Get
directions" link to Google Maps is under it.

**Locations** (`Locations`): a card per location.

| Field | |
|---|---|
| Heading | Optional |
| Locations | Location keys, in the order to show them; empty: every location |

Each card has the location's name and address, buttons with icons to call, chat on WhatsApp and
email (each the location's own, else the site's; none without one), and a **Get directions**
button that opens Google Maps. Screen readers hear which location a directions button is for, and
that it and WhatsApp open a new tab. It is links only, with no JavaScript on the page.

The links and map URLs are built by `web/src/integrations/maps.ts`, the icons are in
`web/src/common/icons.tsx`, and the text is in the Site strings (`getDirections`, `directionsTo`,
`newTab`, `call`, `whatsapp`, `email`, `mapOf`).

## Video

**Video embed** (`VideoEmbed`): a YouTube or Vimeo video. Editors add it to any page in Studio; it
needs no keys.

| Field | |
|---|---|
| Heading | Optional |
| Video address | Required: the video's YouTube or Vimeo address, as copied from the browser or the Share button (`youtube.com/watch?v=…`, `youtu.be/…`, Shorts, `vimeo.com/…`, an unlisted Vimeo video's `vimeo.com/…/hash`). A start time in it (`?t=90`, `#t=1m30s`) is kept |
| Title | Required: what the video is, read by screen readers on the play button and the player |
| Poster | Optional image shown until it plays; empty: a dark frame. YouTube's own thumbnail isn't used: it would load from Google before the visitor plays |
| Caption | Optional text under it |

The page has only the poster and a play button: a link to the video on YouTube or Vimeo, which
works without JavaScript and with Ctrl/Cmd-click opens it in a new tab. A click puts the player in
its place and starts it, so nothing loads from the provider until the visitor plays it. The player
uses the providers' privacy modes (`youtube-nocookie.com`, Vimeo's `dnt=1`) and the page's
language. With the cookie banner on, a notice on the video says it loads from YouTube or Vimeo,
which may set cookies, until the visitor allows maps and videos; playing allows them, as the map's
**Load map** does.

An address that isn't a YouTube or Vimeo video shows nothing and warns at render time. The
addresses are read in `web/src/integrations/video.ts`, the text is in the Site strings
(`playVideo`, `videoConsent`).

## WhatsApp button

**WhatsApp button** (`WhatsAppButton`): a round WhatsApp button in the bottom corner of every page,
right on English pages and left on Arabic ones. The layout places it, like the cookie banner;
editors switch it on in Site settings:

| Site setting | |
|---|---|
| WhatsApp button | On or off; off by default |
| WhatsApp message | Optional text typed in the chat it opens, per language |
| WhatsApp location | Optional location key: that location's WhatsApp number. Empty: the site's, else the first location's |

Without a number there is no button (`whatsappButtonNumber` in `web/src/lib/site.ts`). It is a
plain `wa.me` link that opens a new tab: the WhatsApp app on phones, WhatsApp Web on computers.
Nothing loads from WhatsApp until the visitor taps it, so it doesn't wait for cookie consent. Its
only Script lifts it above the cookie banner while the banner is open. It is 56px, uses WhatsApp's
darker green (white on the bright green is under 2:1 contrast), and screen readers hear the Site
string `whatsappChat` and that it opens a new tab.

## Contact form

**Contact form** (`ContactForm`): name, email, an optional phone number and a message. The Contact
page has one; editors add it to any page in Studio.

| Field | |
|---|---|
| Heading | Optional |
| Intro | Optional text under the heading |
| Ask for a phone number | Adds a phone field the visitor may leave empty |
| Button | Required: the send button |
| Thank-you message | Required: shown in place of the form once it is sent |

Its Script checks the answers when the visitor sends them: a required field left empty, or an email
that isn't one, gets an error under it (linked with `aria-describedby`, the field marked
`aria-invalid`), and the first such field gets the focus. Then it sends them as a JSON POST to the
form provider without leaving the page, shows **Sending…** while it waits, and on a 2xx response
puts the thank-you message in place of the form and moves the focus to it. Otherwise it shows an
error (read out by screen readers) and the visitor can send again.

- **Spam**: a field off screen and out of the tab order catches bots; a POST with it filled in is
  not sent, but the bot sees the thank-you message. With `TURNSTILE_SITE_KEY`, Cloudflare
  Turnstile's check is in the form and its token is sent as `cf-turnstile-response`; the Worker
  checks it with the secret key. Turnstile counts as necessary, so it doesn't
  wait for cookie consent. It loads when the visitor first uses the form (focuses a field or taps
  it), not with the page, so it costs nothing to a page view (or a Lighthouse run) that doesn't
  use the form. Its box keeps the widget's height (72px) empty until then, so nothing moves when
  it appears. Sending before its check has finished shows `formVerify` and sends nothing.
- **Where it sends**: the adapter named by `FORM_PROVIDER` in `web/src/integrations/forms.ts`:
  `worker`, a Cloudflare Worker of the project's own at `FORM_ENDPOINT` (below). Without
  `FORM_PROVIDER` the form is shown but can't send: the render warns, and sending shows the error
  and says why in the browser console.
- **Text**: the labels and messages are Site strings (`formName`, `formEmail`, `formPhone`,
  `formMessage`, `formOptional`, `formRequired`, `formInvalidEmail`, `formSending`, `formError`,
  `formVerify`).

### The Worker

`FORM_PROVIDER=worker` with `FORM_ENDPOINT=https://…` sends the answers to a Cloudflare Worker of
the project's own. Only its URL is in the page; the Worker holds the secrets and does the work:

- checks the Turnstile token (`cf-turnstile-response`) with the secret key, when the site uses
  Turnstile
- checks the answers again (the page's checks are for the visitor, not for safety)
- sends the email, or saves the answers to a CRM
- answers 2xx when done, 4xx or 5xx when not: the form shows the thank-you message or its error
- on another domain than the site, allows the site's origin (CORS, including the `OPTIONS`
  preflight for a JSON POST); on a route of the site's own domain (`/api/contact`) it needs none

It gets `{ name, email, phone, message, cf-turnstile-response }` as JSON (`phone` only when the
form asks for it, the token only with Turnstile), with `Accept: application/json`.

The starter has this Worker, one for each email service, deployed by the IaC:
`workers/contact-form-cloudflare.js` sends with Cloudflare Email Service,
`workers/contact-form-google.js` with Gmail through a Google Apps Script (`google-email/`). The page
is the same either way. Point `FORM_ENDPOINT` at the one you deploy; its settings, answers and setup are in
[The contact form Worker](contact-worker.md).

### Adding a form provider

An adapter turns env values into a target: the URL the answers are posted to and fields sent with
them. Add it to `FORM_ADAPTERS` in `web/src/integrations/forms.ts`, as `worker` is:

```ts
web3forms: {
  env: ["FORM_KEY"],
  target: (env) => ({ url: "https://api.web3forms.com/submit", fields: { access_key: env("FORM_KEY") } }),
},
```

`FORM_PROVIDER=web3forms` then picks it, and the render stops with an error when `FORM_KEY` is
missing or the URL isn't `https://`. The target is in the pages' HTML: only public values (an
access key the provider says is public, never a secret). Add its env values to `web/.env.example`
and the table in [Services](#services), and a test in `web/src/tests/site.test.ts`.

## Cookie consent

A banner at the bottom of every page (the `CookieConsent` widget, placed by the layout like the nav
and footer) asks the visitor what to allow: **Accept all**, **Reject all**, or **Choose**, which shows a
switch for each kind of cookie:

| Category | Covers | Google consent types |
|---|---|---|
| Necessary | What the site needs, such as remembering this choice. Always on | |
| `embeds` | Maps, videos and other content from third parties | |
| `analytics` | Counting visits | `analytics_storage` |
| `marketing` | Ads | `ad_storage`, `ad_user_data`, `ad_personalization` |

- The choice is kept for 6 months in the `consent` cookie, such as `1.embeds.analytics` (`1` is the
  version: nothing allowed). Raise `CONSENT_VERSION` in `web/src/integrations/consent.ts` when
  the categories, or what they cover, change: everyone is asked again.
- **Cookie settings** in the footer opens the banner again. The privacy policy (Site settings)
  is linked from both.
- With the banner on, the layout sets [Google Consent Mode v2](https://developers.google.com/tag-platform/security/guides/consent)
  defaults before anything else: every Google type denied, then what the visitor allowed earlier.
  A Google Analytics or Ads tag added later follows the choice with no more work.
- Its text is in the Site strings (`consentMessage`, `consentAcceptAll` and the other `consent…`
  strings, `alwaysOn`, `cookieSettings`, `privacyPolicy`, `mapConsent`, `loadMap`).
- `COOKIE_CONSENT=off` removes the banner, the footer link and the Consent Mode defaults, and
  third parties load without asking. For a site that sets no cookies beyond necessary ones and
  embeds nothing, or where the project's legal advice says it isn't needed.

A widget that loads a third party checks consent in its Script before loading it, as MapEmbed does.
The banner's Script puts `gDom.streakConsent` on the page (`has`, `grant`, `open`) and sends a
`streak:consent` event on window, with the allowed categories, whenever the visitor chooses.
Read the cookie, not `gDom.streakConsent`: the banner may run after your widget.

```tsx
import { consentOptions, type ConsentOptions } from "../integrations/consent";

const waits = props?.common?.integrations?.consent?.banner ?? false;

{waits && (
  <Script id={`video-script${idSuffix}`} options={{ ...consentOptions(), idSuffix }}>
    {(gDom: GDom, options: ConsentOptions & { idSuffix: string }) => {
      const allowed = () => {
        const [version, ...categories] = (gDom.getCookie(options.cookie) ?? "").split(".");
        return version === String(options.version) && categories.includes("embeds");
      };
      const load = () => { /* set the iframe's src, load the script… */ };
      if (allowed()) return load();
      gDom.addEventListener(options.event, (event) => {
        if ((event as CustomEvent<string[]>).detail?.includes("embeds")) load();
      });
    }}
  </Script>
)}
```

## Services

`web/src/integrations/config.ts` is the only code that reads these env values. Widgets get them as
`props.common.integrations`. Everything there ends up in the pages' HTML, so only public values go
there: a site key, never a secret key. Every service is optional, but one set up halfway (a form
provider without its URL) stops the render with an error naming what is missing.

| Env value | What it does | Without it |
|---|---|---|
| `COOKIE_CONSENT` | `on` (the default) or `off`: the cookie banner, and third parties waiting for consent | The banner is on |
| `GOOGLE_MAPS_API_KEY` | Maps use the Google Maps Embed API. Restrict the key to the site's domains in Google Cloud | Maps use Google's keyless embed |
| `TURNSTILE_SITE_KEY` | Forms show Cloudflare Turnstile's spam check | No spam check |
| `FORM_PROVIDER` | Where forms send their answers: `worker` or `none` (adapters in `web/src/integrations/forms.ts`) | Forms can't send |
| `FORM_ENDPOINT` | With `worker`: the `https://` URL of [the contact form Worker](contact-worker.md) | |

A form provider adds its own env values, such as its key; see
[Adding a form provider](#adding-a-form-provider).

## A new project

1. Fill in the site settings in `web/src/content/site.ts`, and reset them into each dataset
   (`SANITY_STUDIO_DATASET=qa bun run reset site --publish`).
2. Set the env values of the services the project uses in `web/.env.local` (see
   `web/.env.example`).
3. Ask the DevOps team to set the same values where Nexus renders each environment's pages, like
   `SITE_URL` and the CMS values: the handlers read them at render time.

## Adding a service

1. Add its env values to `integrations()` in `web/src/integrations/config.ts`: optional, trimmed,
   and an error when it is set up halfway.
2. Add them to `web/.env.example` and to the table above.
3. Test it in `web/src/tests/site.test.ts`.
