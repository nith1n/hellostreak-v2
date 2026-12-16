// Where forms send their answers. A form provider is an adapter here, picked by FORM_PROVIDER in
// config.ts; add another the same way (docs/integrations.md).
//
// The form's Script sends a JSON POST to the target's url with the visitor's answers and the
// target's fields, and counts any 2xx response as sent. Everything in a target ends up in the
// pages' HTML, so only public values belong in it (a provider's public access key, never a secret).

/** What a form's Script needs to send the answers. */
export interface FormTarget {
  /** An https:// URL that takes a JSON POST. */
  url: string;
  /** Sent with the answers, such as a provider's public access key. */
  fields?: Record<string, string>;
}

export interface FormAdapter {
  /** The env values it needs, besides FORM_PROVIDER. */
  env: readonly string[];
  /** The target, from those env values (each is set and trimmed). */
  target: (env: (name: string) => string) => FormTarget;
}

/** The form providers, by their FORM_PROVIDER name. */
export const FORM_ADAPTERS: Record<string, FormAdapter> = {
  /**
   * A Cloudflare Worker of the project's own at FORM_ENDPOINT. It holds the secrets: it checks the
   * Turnstile token with the secret key, checks the answers, sends the email or saves them, and
   * answers 2xx when done, 4xx or 5xx when not. On another domain than the site, it allows the
   * site's origin (CORS).
   */
  worker: {
    env: ["FORM_ENDPOINT"],
    target: (env) => ({ url: env("FORM_ENDPOINT") }),
  },
};

/** The name of the field a bot fills in and a person doesn't see: an answer with it is not sent. */
export const HONEYPOT = "website";

/** Cloudflare Turnstile's script, which shows the spam check in forms with TURNSTILE_SITE_KEY. */
export const TURNSTILE_SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js";

/** The field Turnstile adds to a form with its token, for the provider or endpoint to check. */
export const TURNSTILE_FIELD = "cf-turnstile-response";
