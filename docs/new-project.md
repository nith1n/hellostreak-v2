# New project setup

Once per project: GitHub, then what the DevOps team's IaC workflows create. The details of each step are in
[the IaC README](../.github/IAC-README.md).

## `.github/iac-config.json`

It is a template. Replace every `<placeholder>`:

- `project_name`, and the `cloudflare` block: account id, compatibility date, R2 location,
  security contact.
- For each environment, the hostnames and zone ids.

<!-- cms:sanity -->
And for Sanity:

- The `sanity` block: your Sanity organization id (sanity.io/manage → Organization settings), so
  the project is created in your organization.
- In each environment, the `sanity-cms` application: `sanity_project_name` (the same in every
  environment, so they share one project), the dataset's `name`, and the CORS origins: the site and
  Studio (`cms-qa.<domain>`). Add `https://<pages_name>.pages.dev` too if editors will use that
  address. `webhooks` stays empty: nothing on the site receives them.
- In each environment's `extra_variables`: `SANITY_STUDIO_DATASET` is the `sanity-cms` dataset's
  `name`; `CF_PAGES_WEB_CMS_NAME` and `CF_PAGES_PROD_BRANCH` match the `cms-sanity` application's
  `pages_name` and `pages_prod_branch`; `CF_ACCOUNT_ID` matches `cloudflare.account_id`.
  `SANITY_STUDIO_PROJECT_ID` is filled in after Sanity Create ([below](#sanity)).
- In prod, `transfer-cms-assets-r2` and its bucket `assets-<website-name>-upload` serve the CMS's files
  from Cloudflare: delete both if the project doesn't need that.
<!-- /cms:sanity -->

Then **delete what this project doesn't use**: every application listed is created in
Cloudflare. The file has examples you'll often not need: the DevOps team's email workers (`email-…`),
the sitemap generator, and the `SHARED_*` / `DEV_ONLY_*` variables and secrets. Their full examples stay in [the IaC README](../.github/IAC-README.md), to
add back later. Remove an environment you don't use from the file and from the `options` of each
workflow in `.github/workflows/`.

<!-- email -->
The contact form's Worker is there too: delete it if the site has no contact form. See
[The contact form Worker](contact-worker.md).
<!-- /email -->

<!-- starter -->
Make the project with [the CLI](../create/README.md): it leaves only the applications of the CMS and
email service it uses. In a copy of this repo, keep one contact form Worker, `contact-form-cloudflare` or
`contact-form-google`, never both: they have the same hostname.
<!-- /starter -->

Commit it to the default branch: the workflows read it from there.

## GitHub

In the repo's settings:

1. Install the `streakjs-iac-bot` GitHub App on the repo ([how](../.github/IAC-README.md#1-install-the-valoriz-github-app)).
2. **Secrets and variables → Actions**: add the variable `GH_APP_CLIENT_ID` and the secret
   `GH_APP_PRIVATE_KEY`, from the DevOps team.
3. Create the Cloudflare token with `.github/create-iac-token.sh`
   ([how](../.github/IAC-README.md#cloudflare-api-token)) and add it as the repository secret `CF_API_TOKEN`.
4. **Settings → Environments → `prod`** (after the first Onboard creates it): add required
   reviewers, so nothing runs against production unapproved.
   <!-- cms:sanity -->
5. Create a Sanity organization token (sanity.io/manage → Organization settings → API → Tokens,
   with **Blueprints** and **Manage Access (Editor)**;
   [how](../.github/IAC-README.md#sanity-infrastructure-platform-sanity)) and add it as the
   repository secret `SANITY_IAC_TOKEN`.
   <!-- /cms:sanity -->

## Cloudflare

For each environment, in **Actions**:

1. **IaC: Onboard**. Leave the token fields empty: workflow inputs are visible to anyone who can read
   the repo, and the repository secrets are used instead. This creates the GitHub Environment and
   its variables.
2. **IaC: Cloudflare Create** with `plan`, read the plan, then again with `apply`.

Then the [manual steps after the first apply](../.github/IAC-README.md#6-manual-steps-after-first-apply).

**IaC: Cloudflare Destroy** deletes the environment's Workers, buckets and Pages project.

<!-- cms:sanity -->
## Sanity

After onboarding each environment:

1. In **Actions**, **IaC: Sanity Create** with `plan`, read the plan, then again with `apply`. The
   first environment creates the Sanity project; the others find it by `sanity_project_name`. Each
   adds its dataset and CORS origins.
2. The first time only: copy the project id from the apply's `project_ids` output into
   `SANITY_STUDIO_PROJECT_ID` in every environment's `extra_variables`, commit, and run
   **IaC: Onboard** again for the environments already onboarded.
3. Set Studio up locally with the project id and a dataset: [Sanity setup](sanity/README.md#set-up-your-project).
4. Put the content in code into each dataset, in `studio`:

   ```bash
   SANITY_STUDIO_DATASET=qa bun run reset all --publish
   ```

5. **Actions → CD: CMS Deploy**, for each environment. Open Studio and log in.

**IaC: Sanity Destroy** deletes the environment's dataset, with all its content (the project stays).
<!-- /cms:sanity -->

## The site

**Actions → CD: Streak Release**, with a new tag (`v0.1.0`) and a name. It checks and builds
`web/`, and attaches the build to a GitHub Release as `build-output.zip`. Nexus takes it from
the release, renders the pages and puts them in the environment's R2 bucket.

The pages' canonical and hreflang links need the environment's address in `SITE_URL`
(`https://www.example.com`), set where Nexus renders the pages; ask the
DevOps team to add it for each environment. Without it the pages have none.

The same goes for the integrations the project uses (a Google Maps key, a form provider): see
[Integrations](integrations.md#a-new-project).

Release again after a change in code.

<!-- cms:sanity -->
The CMS env values (`CMS`, `SANITY_PROJECT_ID`, `SANITY_DATASET`) are set there too. The release
builds the sitemap from the code only (`CMS=none`), so pages made in Studio, and widgets added or
reordered in Studio, aren't in it yet.
<!-- /cms:sanity -->

## Worker secrets

Only if a worker in `iac-config.json` lists `secret_vars`: set them in the `WORKER_SECRETS`
environment secret ([how](../.github/IAC-README.md#worker-secrets-secret_vars)), then run Create again.
