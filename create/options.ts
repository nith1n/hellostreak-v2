// What a new project can choose, and what in this repo belongs to each choice. A project gets
// everything here except what belongs only to options it didn't choose. Text in files every project
// has is cut by markers instead (markers.ts).

export interface Option {
  /** Shown when the CLI asks. */
  label: string;
  /** Its files: a path in the repo, or a folder ending in "/". */
  files: string[];
  /** Its applications in .github/iac-config.json, by name, in every environment. */
  iacApplications: string[];
  /** Its top-level blocks in .github/iac-config.json. */
  iacBlocks?: string[];
  /** Its names in extra_variables in .github/iac-config.json. */
  iacVariables?: string[];
  /** Its workspace folders in package.json. */
  workspaces?: string[];
  /** Its scripts in package.json. */
  scripts?: string[];
}

/** The CMSs, by the name the CMS env value selects them with (web/src/sources/<name>.ts, which exports <name>). */
export const CMS: Record<string, Option> = {
  sanity: {
    label: "Sanity",
    files: [
      "studio/",
      "docs/sanity/",
      "web/src/sources/sanity.ts",
      "web/src/tests/sanity.test.ts",
      ".github/workflows/cd-sanity-pages.yml",
      ".github/workflows/iac-sanity-create.yml",
      ".github/workflows/iac-sanity-destroy.yml",
    ],
    iacApplications: ["cms-sanity", "sanity-cms", "assets-<website-name>-upload", "transfer-cms-assets-r2"],
    iacBlocks: ["sanity"],
    // The CF_ ones are only read by cd-sanity-pages.yml.
    iacVariables: [
      "SANITY_STUDIO_DATASET",
      "SANITY_STUDIO_PROJECT_ID",
      "CF_ACCOUNT_ID",
      "CF_PAGES_WEB_CMS_NAME",
      "CF_PAGES_PROD_BRANCH",
    ],
    workspaces: ["studio"],
    scripts: ["dev:studio"],
  },
};

/** What every email service has. */
const EMAIL_FILES = ["docs/contact-worker.md", "workers/contact-form-checks.ts"];

/** The email services the contact form's Worker can send with. */
export const EMAIL: Record<string, Option> = {
  cloudflare: {
    label: "Cloudflare Email Service",
    files: [...EMAIL_FILES, "workers/contact-form-cloudflare.js", "workers/contact-form-cloudflare.test.ts"],
    iacApplications: ["contact-form-cloudflare"],
  },
  google: {
    label: "Google (Gmail through Apps Script)",
    files: [
      ...EMAIL_FILES,
      "google-email/",
      "workers/contact-form-google.js",
      "workers/contact-form-google.test.ts",
      "workers/contact-form-google-script.test.ts",
    ],
    iacApplications: ["contact-form-google"],
  },
};

/** What only this repo has: no project gets it. */
export const STARTER: Option = {
  label: "The starter",
  files: ["create/"],
  iacApplications: [],
  scripts: ["create", "create:pack"],
};

/** The starter's own names, and what they become in a project called name. */
export const names = (name: string): [string, string][] => [
  ["hellostreak-v2", name],
  ["hello-streak-app", name],
  // Studio's: a workspace can't have the root's name.
  ["hello-streak-v2", `${name}-studio`],
];
