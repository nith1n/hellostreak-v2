// The third-party services the site's widgets use, from env values: the only place that reads them.
// Widgets get it as props.common.integrations. Everything here ends up in the pages' HTML, so only
// public, browser-safe values belong here (a site key, never a secret key).
//
// Every service is optional: a widget whose service isn't set up falls back (a map without a key
// uses Google's keyless embed) or shows nothing. A service set up halfway is an error.

/** Where a form's answers are sent, by FORM_PROVIDER, and the env values each one needs. */
export const FORM_PROVIDERS = {
  /** web3forms.com: FORM_KEY is the access key. */
  web3forms: ["FORM_KEY"],
  /** formspree.io: FORM_KEY is the form's id ("xyzabcd"). */
  formspree: ["FORM_KEY"],
  /** Any URL that takes a JSON POST, such as your own Cloudflare Worker: FORM_ENDPOINT. */
  endpoint: ["FORM_ENDPOINT"],
} as const;

export type FormProvider = keyof typeof FORM_PROVIDERS;

export interface Integrations {
  consent: {
    /** Whether the cookie banner is shown and third parties wait for consent (COOKIE_CONSENT, on by default). */
    banner: boolean;
  };
  maps: {
    /** A Google Maps API key (GOOGLE_MAPS_API_KEY), restricted to the site's domains. */
    googleKey?: string;
  };
  captcha: {
    /** A Cloudflare Turnstile site key (TURNSTILE_SITE_KEY): forms show the challenge with it. */
    turnstileSiteKey?: string;
  };
  /** Where forms send their answers; none without FORM_PROVIDER. */
  forms?: {
    provider: FormProvider;
    key?: string;
    endpoint?: string;
  };
}

const env = (name: string): string | undefined => process.env[name]?.trim() || undefined;

const isFormProvider = (name: string): name is FormProvider => Object.hasOwn(FORM_PROVIDERS, name);

const formsConfig = (): Integrations["forms"] => {
  const provider = env("FORM_PROVIDER");
  if (!provider || provider === "none") return undefined;
  if (!isFormProvider(provider)) {
    throw new Error(`[integrations] FORM_PROVIDER="${provider}" is not one of: ${[...Object.keys(FORM_PROVIDERS), "none"].join(", ")}`);
  }
  const missing = FORM_PROVIDERS[provider].filter((name) => !env(name));
  if (missing.length > 0) throw new Error(`[integrations] FORM_PROVIDER=${provider} needs ${missing.join(" and ")}`);
  const endpoint = env("FORM_ENDPOINT");
  if (endpoint && !/^https:\/\//.test(endpoint)) {
    throw new Error(`[integrations] FORM_ENDPOINT must be an https:// URL, not "${endpoint}"`);
  }
  return { provider, key: env("FORM_KEY"), endpoint };
};

const consentBanner = (): boolean => {
  const value = env("COOKIE_CONSENT") ?? "on";
  if (value !== "on" && value !== "off") throw new Error(`[integrations] COOKIE_CONSENT must be on or off, not "${value}"`);
  return value === "on";
};

/** The integrations set up for this environment, from its env values. */
export const integrations = (): Integrations => ({
  consent: { banner: consentBanner() },
  maps: { googleKey: env("GOOGLE_MAPS_API_KEY") },
  captcha: { turnstileSiteKey: env("TURNSTILE_SITE_KEY") },
  forms: formsConfig(),
});
