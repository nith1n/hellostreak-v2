# Contact form email through Google (Apps Script)

`google.js` is a Google Apps Script web app that emails the contact form's messages from a Google
account (Gmail or Google Workspace). The contact form Worker calls it when its `EMAIL_SERVICE` is
`google`. Neither the page nor the visitor ever sees its URL:

```
ContactForm (page)  ──►  contact-form Worker  ──►  this Apps Script  ──►  Gmail  ──►  your inbox
                         (checks, Turnstile)       (SHARED_SECRET)
```

The Worker does every check (origin, size, honeypot, rate limit, Turnstile, the answers). The script
only accepts a request carrying the shared secret, and emails `TO_EMAILS` only: who receives the
email never comes from the request. See [The contact form Worker](../docs/contact-worker.md).

## Files

| File | What |
|---|---|
| `google.js` | The script: `doPost` sends the email, `doGet` answers that it's running |
| `appsscript.json` | The manifest: V8, runs as the account that deploys it, callable without a Google sign-in |
| `.clasp.json.example` | For pushing with `clasp` (below); copy to `.clasp.json`, which git ignores |

## Setting it up

1. **Create the project.** At [script.google.com](https://script.google.com), sign in with the
   account the emails should come from and click **New project**. Rename it (`<site> contact form`).
2. **Add the code.** Replace the contents of `Code.gs` with `google.js`. Or push it with `clasp` (below).
3. **Show the manifest and replace it.** In **Project Settings**, tick *Show "appsscript.json"
   manifest file in editor*, then replace `appsscript.json` with this folder's.
4. **Set the Script Properties.** In **Project Settings → Script Properties**:

   | Property | What | Example |
   |---|---|---|
   | `SHARED_SECRET` | A long random value, the same as the Worker's `CONTACT_GOOGLE_SCRIPT_SECRET` (`openssl rand -hex 32`) | `3f9c…` |
   | `TO_EMAILS` | Where messages go; several separated by commas | `contact@example.com` |
   | `CC_EMAILS` | Optional: copied on every message | `manager@example.com` |
   | `PROJECT_NAME` | Optional: starts the subject and names the sender | `Example` |

5. **Deploy.** **Deploy → New deployment**, type **Web app**, *Execute as* **Me**, *Who has access*
   **Anyone**. Click **Deploy**.
6. **Authorize.** Allow the script to send email as you. On an account outside Google Workspace
   Google warns that the app isn't verified: **Advanced → Go to … (unsafe)** → **Allow**. It's your own script.
7. **Copy the web app URL** (ends in `/exec`). Opening it in a browser shows
   `{"success":true,"status":"running"}`.
8. **Point the Worker at it.** In the `contact-form` application in `.github/iac-config.json`, set
   `EMAIL_SERVICE` to `google` and add `CONTACT_GOOGLE_SCRIPT_URL` and `CONTACT_GOOGLE_SCRIPT_SECRET` to `secret_vars`,
   with their values in `WORKER_SECRETS`. See [The contact form Worker](../docs/contact-worker.md#sending-with-google).

Use one script (with its own `SHARED_SECRET`) per environment, so a QA message never reaches the
real inbox.

## Changing it

After editing the script, **Deploy → Manage deployments → Edit (pencil) → Version: New version →
Deploy**. That keeps the same `/exec` URL. A **New deployment** would give a new URL, which the
Worker's `CONTACT_GOOGLE_SCRIPT_URL` would then need.

With [`clasp`](https://github.com/google/clasp) (turn on the Apps Script API in
[your settings](https://script.google.com/home/usersettings) first):

```bash
bunx @google/clasp login
cp .clasp.json.example .clasp.json     # put in the Script ID (Project Settings)
bunx @google/clasp push --force        # replaces the code in the project with this folder's
bunx @google/clasp deploy --deploymentId <deployment id> --description "contact form"
```

`push --force` overwrites the project, so edit `google.js` here, not in the online editor.

Keep the contract at the top of `google.js` in step with `sendWithGoogle` in
`workers/contact-form-cf-worker.js`. The tests (`bun test ./workers` from the repo root) run the
script with Google's services stubbed.

## Limits

Google limits how many emails a script sends: about 100 recipients a day on a personal Gmail
account, 1,500 on Google Workspace (see Google's
[quotas](https://developers.google.com/apps-script/guides/services/quotas)). Over the limit the
script answers `send_failed`, and so does the Worker.
