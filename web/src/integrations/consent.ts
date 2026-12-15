// Cookie consent: what a visitor allowed, kept in one cookie every widget can read. The banner
// (CookieConsent) writes it; a widget that loads a third party (a map, a video, analytics) checks
// it before loading, and listens for CONSENT_EVENT to load once the visitor allows it.
//
// The cookie is "<version>.<category>.<category>…": "1.embeds.analytics", or "1" when the visitor
// allowed nothing. A cookie with an older version counts as no choice, so the banner asks again:
// raise CONSENT_VERSION when the categories, or what they cover, change.
//
// Scripts run in the browser and can't import this file: they get these values through options.

/** What a visitor can allow. Necessary cookies need no consent and aren't one of them. */
export const CONSENT_CATEGORIES = ["embeds", "analytics", "marketing"] as const;

export type ConsentCategory = (typeof CONSENT_CATEGORIES)[number];

export const CONSENT_COOKIE = "consent";
export const CONSENT_VERSION = 1;
/** How long a choice is kept before the banner asks again. */
export const CONSENT_DAYS = 182;
/** Sent on window when the visitor chooses, with the allowed categories as detail. */
export const CONSENT_EVENT = "streak:consent";

/** What every Script working with consent gets through options. */
export const consentOptions = () => ({
  cookie: CONSENT_COOKIE,
  version: CONSENT_VERSION,
  days: CONSENT_DAYS,
  event: CONSENT_EVENT,
});

export type ConsentOptions = ReturnType<typeof consentOptions>;

/** The categories a cookie value allows; undefined when there is no choice (no cookie, or an older version). */
export const parseConsent = (value: string | null | undefined): ConsentCategory[] | undefined => {
  const [version, ...allowed] = (value ?? "").split(".");
  if (version !== String(CONSENT_VERSION)) return undefined;
  return CONSENT_CATEGORIES.filter((category) => allowed.includes(category));
};

/** The cookie value for the allowed categories. */
export const consentValue = (allowed: readonly string[]) =>
  [CONSENT_VERSION, ...CONSENT_CATEGORIES.filter((category) => allowed.includes(category))].join(".");

/** Google's consent types (Consent Mode v2) each category grants. */
export const GOOGLE_CONSENT_TYPES: Record<ConsentCategory, string[]> = {
  embeds: [],
  analytics: ["analytics_storage"],
  marketing: ["ad_storage", "ad_user_data", "ad_personalization"],
};

/** Google's consent types, each granted or denied, for the allowed categories. */
export const googleConsent = (allowed: readonly string[]) =>
  Object.fromEntries(
    CONSENT_CATEGORIES.flatMap((category) =>
      GOOGLE_CONSENT_TYPES[category].map((type) => [type, allowed.includes(category) ? "granted" : "denied"]),
    ),
  );

/**
 * Google Consent Mode v2 defaults, for the page head before any Google tag: everything denied,
 * then what the visitor allowed on an earlier visit. A Google Analytics or Ads tag added later
 * follows it; the banner sends an update when the visitor chooses.
 */
export const consentModeScript = () => {
  const types = JSON.stringify(GOOGLE_CONSENT_TYPES);
  return [
    "window.dataLayer=window.dataLayer||[];",
    // gtag and dataLayer are globals, as Google's tags expect; the rest stays inside the function.
    "function gtag(){window.dataLayer.push(arguments);}",
    `(function(){var t=${types},c=(document.cookie.match(/(?:^|; )${CONSENT_COOKIE}=([^;]*)/)||[])[1]||"",p=c.split("."),d={},u={};`,
    `for(var k in t)t[k].forEach(function(n){d[n]="denied";if(p[0]==="${CONSENT_VERSION}"&&p.indexOf(k)>0)u[n]="granted";});`,
    'gtag("consent","default",Object.assign({wait_for_update:500},d));',
    'if(Object.keys(u).length)gtag("consent","update",u);})();',
  ].join("");
};
