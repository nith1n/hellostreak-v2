// The third-party services the site's widgets use, from env values: the only place that reads them.
// Widgets get it as props.common.integrations. Everything here ends up in the pages' HTML, so only
// public, browser-safe values belong here (a site key, never a secret key).
//
// Every service is optional: a widget whose service isn't set up falls back (a map without a key
// uses Google's keyless embed) or shows nothing. A service set up halfway is an error.

import { FORM_ADAPTERS, type FormTarget } from "./forms";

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
  /** Where forms send their answers (FORM_PROVIDER, an adapter in forms.ts); none without it. */
  forms?: FormTarget & { provider: string };
}

const env = (name: string): string | undefined => process.env[name]?.trim() || undefined;

const formsConfig = (): Integrations["forms"] => {
  const provider = env("FORM_PROVIDER");
  if (!provider || provider === "none") return undefined;
  const adapter = Object.hasOwn(FORM_ADAPTERS, provider) ? FORM_ADAPTERS[provider] : undefined;
  if (!adapter) {
    throw new Error(
      `[integrations] FORM_PROVIDER="${provider}" is not one of: ${[...Object.keys(FORM_ADAPTERS), "none"].join(", ")}`,
    );
  }
  const missing = adapter.env.filter((name) => !env(name));
  if (missing.length > 0) throw new Error(`[integrations] FORM_PROVIDER=${provider} needs ${missing.join(" and ")}`);
  const target = adapter.target((name) => env(name) ?? "");
  if (!/^https:\/\//.test(target.url)) {
    throw new Error(`[integrations] FORM_PROVIDER=${provider} sends to "${target.url}", not an https:// URL`);
  }
  return { provider, ...target };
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
