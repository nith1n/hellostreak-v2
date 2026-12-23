# The contact form Worker

The site's pages are static, so the contact form can't hold a secret: anything in a page is
public. The form sends its answers to a Cloudflare Worker of the project's own, which holds the
secrets, checks the message and emails it:

| Worker | Sends with |
|---|---|
| `workers/contact-form-cloudflare.js` | Cloudflare Email Service <!-- email:cloudflare --> |
| `workers/contact-form-google.js` | Gmail, through a Google Apps Script (`google-email/`) <!-- email:google --> |

```
Visitor's browser  ──►  the Worker         ──►  the email service  ──►  your inbox
 (ContactForm)          (checks, secrets)
```

<!-- starter -->
There is one Worker per email service, and a project deploys one of them. Everything before sending
is the same in each, and so is the page: it only knows the Worker's URL.
<!-- /starter -->

The DevOps team's email Workers (`email-cloudflare`, `email-resend`, `email-googleapps` in
`iac-config.json`) aren't for this: the caller sends `to`, `from` and the email with a shared
`X-API-Key`, which a page can't keep secret. They suit code on a server; this Worker is for a form.

## What it does

For a `POST` from one of `ALLOWED_ORIGINS`, in order:

1. Refuses anything that isn't JSON, or is larger than 32 KB.
2. Answers success, and sends nothing, when the hidden honeypot field (`website`) is filled in.
3. Refuses a sixth message from one IP within 10 minutes. The count lives in one Worker instance,
   so it's a light brake: Turnstile and the zone's rate limiting rule (from the IaC) do the rest.
4. Checks the Turnstile token (`cf-turnstile-response`) with the secret key.
5. Checks the answers: an email address and a message are required; name, phone and message have
   length limits; a phone number, if given, looks like one.
6. Emails them, with Reply-To the visitor, as text and HTML (escaped). The recipients, sender and
   subject come from the settings below, never from the request.

It answers `200 { "success": true }`, or a 4xx/5xx `{ "success": false, "error": "<code>" }`, with
`fields` naming each invalid field (`{ "email": "invalid" }`). Codes, not sentences: the form shows
its own text, in the page's language.

| Status | `error` | When |
|---|---|---|
| 400 | `invalid_json`, `invalid_fields`, `captcha_failed` | A bad body, wrong answers, a failed Turnstile check |
| 403 | `origin_not_allowed` | The page's origin isn't in `ALLOWED_ORIGINS` |
| 413, 415 | `too_large`, `unsupported_media_type` | More than 32 KB, or not JSON |
| 429 | `rate_limited` | Too many messages from one IP |
| 500 | `not_configured` | An env value, the secret or the binding is missing (see the Worker's logs) |
| 502 | `send_failed` | The email service didn't send the email (see the Worker's logs) |

## Its settings

In `.github/iac-config.json`, the Worker's application in each environment, named after its file.
Besides these it has its email service's own settings (below).

<!-- starter -->
A project made with [the CLI](../create/README.md) has one. In a copy of this repo, **delete the
other**: both have the same hostname, so they can't be deployed together.
<!-- /starter -->

| Setting | Where | What |
|---|---|---|
| `ALLOWED_ORIGINS` | `env_vars` | The site's origins, separated by commas. Add `http://localhost:3690` in an environment you test the form against from `bun run dev` |
| `TURNSTILE` | `env_vars`, optional | `off` accepts messages without the Turnstile check, for a site without `TURNSTILE_SITE_KEY`. Without it, a missing secret key is an error, never a skipped check |
| `CF_TURNSTILE_SECRET_KEY` | `secret_vars`; its value in the `WORKER_SECRETS` secret ([how](../.github/IAC-README.md#worker-secrets-secret_vars)) | Turnstile's secret key, the pair of the site's `TURNSTILE_SITE_KEY` |

`worker_script_path` is `../workers/<the Worker's file>`: the IaC reads it relative to the
checked-out infra repo, so `../` is this repo. The script is uploaded as it is (no build step), so
it stays one plain JavaScript file with no imports.

## Setting it up for a project

1. Set up the email service (below).
2. In Cloudflare **Turnstile**, add a widget for the site's domains (plus `localhost` for
   development). It gives a site key and a secret key.
3. Fill in the Worker's application in `.github/iac-config.json` for each environment: its settings
   and its hostname (`contact.<website-name>.com`).
4. Add the values of the application's `secret_vars` to the environment's `WORKER_SECRETS`, then run
   the Create workflow.
5. Set the site's env values (`web/.env.local`, and where Nexus renders the pages):
   `FORM_PROVIDER=worker`, `FORM_ENDPOINT=https://contact.<website-name>.com` and
   `TURNSTILE_SITE_KEY=<the site key>`. See [Integrations](integrations.md).

<!-- email:cloudflare -->
## Sending with Cloudflare

`contact-form-cloudflare` sends with Cloudflare Email Service. Set up the sender's domain first, in
**Email Service** (Email Sending) in Cloudflare: without it Email Service refuses the email, and the
form gets `send_failed`.

| Setting | Where | What |
|---|---|---|
| `CONTACT_RECIPIENT_EMAIL` | `env_vars` | Where messages go; several separated by commas |
| `CONTACT_SENDER_EMAIL` | `env_vars` | The From address, on the domain set up in Email Service |
| `CONTACT_SITE_NAME` | `env_vars`, optional | Starts the subject: `[Example] Message from Ana` |
| `EMAIL` | `send_email_bindings` | The Email Service binding |
<!-- /email:cloudflare -->

<!-- email:google -->
## Sending with Google

`contact-form-google` hands the checked message to a Google Apps Script web app
(`google-email/google.js`), which sends it with Gmail from the Google account that deployed it.
The script holds the recipients (`TO_EMAILS`, `CC_EMAILS`) and the subject's name (`PROJECT_NAME`)
in its Script Properties, and refuses any request without its `SHARED_SECRET`.

| Setting | Where | What |
|---|---|---|
| `CONTACT_GOOGLE_SCRIPT_URL` | `secret_vars` (value in `WORKER_SECRETS`) | The script's web app URL, `https://script.google.com/macros/s/…/exec` |
| `CONTACT_GOOGLE_SCRIPT_SECRET` | `secret_vars` (value in `WORKER_SECRETS`) | The same value as the script's `SHARED_SECRET` |

The `CONTACT_` names keep them apart from the DevOps `email-googleapps` Worker's
`GOOGLE_SCRIPT_URL`: `WORKER_SECRETS` is one set of names for the whole environment. Setting up
the script, its properties and redeploying it: [google-email/README.md](../google-email/README.md).

Gmail sends from the account that deployed the script, and Google limits it to about 100
recipients a day on a personal account (1,500 on Google Workspace). On `send_failed`, see the script's
executions in Apps Script.
<!-- /email:google -->

## Changing it

The tests are next to the Worker: `bun test ./workers` from the repo root. `contact-form-checks.ts`
has the tests of the checks before sending.

<!-- starter -->
They run against every Worker: each has its own copy of the checks, so change them in all of them.
<!-- /starter -->

<!-- email:google -->
The Google script is tested too, with Google's services stubbed (`contact-form-google-script.test.ts`).
<!-- /email:google -->

Keep the contract above in step
with the form (`web/src/widgets/ContactForm.tsx`, `web/src/integrations/forms.ts`): the field
names, the honeypot's name and the token's field.

To add an email service, copy a Worker to `workers/contact-form-<service>.js` and change its header,
`NEEDS`, `configured` and `send`. Add a test file that runs `testChecks` and tests the sending, an
application in `.github/iac-config.json`, and its settings here.
