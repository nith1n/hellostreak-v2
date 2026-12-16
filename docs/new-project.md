# New project setup

Once per project started from this starter: the Sanity datasets, GitHub, and Cloudflare. The
details of each Cloudflare step are in [Infrastructure](infra.md).

## 1. Sanity

1. Create a project at [sanity.io/manage](https://www.sanity.io/manage), with a dataset per
   environment (for example `development`, `qa`, `production`). Note the project id.
2. Set it up locally: [Sanity setup](sanity/README.md#set-up-your-project).

## 2. `.github/iac-config.json`

It is a template. Replace every `<placeholder>`:

- `project_name`, and the `cloudflare` block: account id, compatibility date, R2 location,
  security contact.
- For each environment: the hostnames and zone ids, and in `extra_variables` the Sanity project
  id and dataset. `CF_PAGES_WEB_CMS_NAME` and `CF_PAGES_PROD_BRANCH` must match the `cms-sanity`
  application's `pages_name` and `pages_prod_branch`; `CF_ACCOUNT_ID` matches
  `cloudflare.account_id`.

Then **delete what this project doesn't use**: every application listed is created in
Cloudflare. The file has examples you'll often not need: the email workers, the contact form
worker (keep it if the site has the contact form; see [The contact form Worker](contact-worker.md)),
the asset upload worker and bucket, the sitemap generator, and the `SHARED_*` / `DEV_ONLY_*` variables and
secrets. Their full examples stay in [Infrastructure](infra.md), to add back later. Remove an
environment you don't use from the file and from the `options` of each workflow in
`.github/workflows/`.

Commit it to the default branch: the workflows read it from there.

## 3. GitHub

In the repo's settings:

1. Install the `streakjs-iac-bot` GitHub App on the repo ([how](infra.md#1-install-the-valoriz-github-app)).
2. **Secrets and variables → Actions**: add the variable `GH_APP_CLIENT_ID` and the secret
   `GH_APP_PRIVATE_KEY`, from the DevOps team.
3. Create the Cloudflare token with `.github/create-iac-token.sh`
   ([how](infra.md#cloudflare-api-token)) and add it as the repository secret `CF_API_TOKEN`.

## 4. Cloudflare

For each environment, in **Actions**:

1. **IaC: Onboard**. Leave the `cf_api_token` field empty: workflow inputs are visible to
   anyone who can read the repo, and the repository secret is used instead. This creates the
   GitHub Environment and its variables.
2. **IaC: Cloudflare Create** with `plan`, read the plan, then again with `apply`.
3. **Settings → Environments → `prod`**: add required reviewers, so nothing runs against
   production unapproved.

Then the [manual steps after the first apply](infra.md#6-manual-steps-after-first-apply).

## 5. Studio

1. In sanity.io/manage → API → CORS origins, add each environment's Studio address with
   **Allow credentials**: the custom domain (`https://cms-qa.<domain>`) and
   `https://<pages_name>.pages.dev`.
2. Put the content in code into each dataset, in `studio`:

   ```bash
   SANITY_STUDIO_DATASET=qa bun run reset all --publish
   ```

3. **Actions → CD: CMS Deploy**, for each environment. Open Studio and log in.

## 6. The site

**Actions → CD: Streak Release**, with a new tag (`v0.1.0`) and a name. It checks and builds
`web/`, and attaches the build to a GitHub Release as `build-output.zip`. Nexus takes it from
the release, renders the pages and puts them in the environment's R2 bucket.

The pages' canonical and hreflang links need the environment's address in `SITE_URL`
(`https://www.example.com`), set where Nexus renders the pages, like the CMS values; ask the
DevOps team to add it for each environment. Without it the pages have none.

The same goes for the integrations the project uses (a Google Maps key, a form provider): see
[Integrations](integrations.md#a-new-project).

Release again after a change in code. The release builds the sitemap from the code only
(`CMS=none`), so pages made in Studio, and widgets added or reordered in Studio, aren't in it yet.

## 7. Worker secrets

Only if a worker in `iac-config.json` lists `secret_vars`: set them in the `WORKER_SECRETS`
environment secret ([how](infra.md#worker-secrets-secret_vars)), then run Create again.
