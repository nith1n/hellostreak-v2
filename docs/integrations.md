# Integrations

The starter comes with the wiring for the services sites often need. A project gives each one its
own values, and the widgets that use it work. A widget whose service isn't set up falls back to a
version without it, or shows nothing.

There are two kinds of settings:

| What | Where | Who |
|---|---|---|
| The business: name, contacts, locations, opening hours, social links | **Site settings**: `web/src/content/site.ts`, then the Site settings document in Studio | Editors |
| The services' keys: Google Maps, the form provider, Turnstile | Env values (`web/.env.local`, and where Nexus renders the pages) | Developers |

## Site settings

`web/src/content/site.ts` has its fields and the starter's example content; replace the content
with the project's own, then put it in Sanity with `bun run reset site --publish` (in `studio`).
From then on editors change it in Studio: see [Editing in Studio](sanity/editing.md#site-settings).

Widgets read it as `props.common.site`, in the page's locale (the address and names are
translated; phone numbers, coordinates and hours are the same in every locale). A widget that shows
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
with capitals or spaces, coordinates out of range, an unknown day, a time not written `09:00`, or a
time zone that doesn't exist.

PageHead turns the site settings into [schema.org](https://schema.org) structured data (an
Organization and a LocalBusiness per location), so search engines can show the address, hours and
phone. It needs only the business's name; with `SITE_URL` it also has the site's address.

## Services

`web/src/integrations/config.ts` is the only code that reads these env values. Widgets get them as
`props.common.integrations`. Everything there ends up in the pages' HTML, so only public values go
there: a site key, never a secret key. Every service is optional, but one set up halfway (a form
provider without its key) stops the render with an error naming what is missing.

| Env value | What it does | Without it |
|---|---|---|
| `GOOGLE_MAPS_API_KEY` | Maps use the Google Maps Embed/JavaScript API. Restrict the key to the site's domains in Google Cloud | Maps use Google's keyless embed |
| `TURNSTILE_SITE_KEY` | Forms show Cloudflare Turnstile's spam check | No spam check |
| `FORM_PROVIDER` | Where forms send their answers: `web3forms`, `formspree`, `endpoint`, or `none` | Forms aren't shown |
| `FORM_KEY` | The access key (`web3forms`) or the form's id (`formspree`) | |
| `FORM_ENDPOINT` | With `endpoint`: an `https://` URL that takes a JSON POST, such as your own Cloudflare Worker | |

`endpoint` is for a backend of the project's own: it gets the form's answers and does what the
project needs (send an email, check the Turnstile token with the secret key, save to a CRM).
Secret keys stay there.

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
