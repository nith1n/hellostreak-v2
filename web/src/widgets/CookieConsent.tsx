import { Script, type GDom } from "streak-forge/components";
import { CONSENT_CATEGORIES, GOOGLE_CONSENT_TYPES, consentOptions, type ConsentOptions } from "../integrations/consent";
import type { SiteCommon } from "../lib/siteCommon";

type CookieConsentProps = {
  data?: Record<string, never>;
  common?: Partial<SiteCommon>;
};

/** What the banner's Script puts on window for other widgets: gDom.streakConsent. */
export interface StreakConsent {
  /** Whether the visitor allowed a category. */
  has: (category: string) => boolean;
  /** Allows one more category, keeping the visitor's other choices: a map's "Load map" button. */
  grant: (category: string) => void;
  /** Shows the banner with each category's switch: the footer's Cookie settings link. */
  open: () => void;
}

type Strings = NonNullable<SiteCommon["strings"]>;

const CATEGORY_TEXT: Record<(typeof CONSENT_CATEGORIES)[number], [keyof Strings, keyof Strings]> = {
  embeds: ["consentEmbeds", "consentEmbedsHint"],
  analytics: ["consentAnalytics", "consentAnalyticsHint"],
  marketing: ["consentMarketing", "consentMarketingHint"],
};

const buttonClass = "rounded-lg px-4 py-2 text-sm font-medium transition-colors";

// The cookie banner, on every page (the layout places it) unless COOKIE_CONSENT is off. It is in the
// page's HTML hidden: its Script shows it while the visitor hasn't chosen, and again from the
// footer's Cookie settings link. See src/integrations/consent.ts for the cookie and the event.
const CookieConsent = (props: CookieConsentProps) => {
  if (!props?.common?.integrations?.consent?.banner) return null;
  const strings = props?.common?.strings;
  const privacyPolicy = props?.common?.site?.privacyPolicy;

  return (
    <section
      id="cookie-consent"
      aria-label={strings?.consentLabel || undefined}
      hidden
      className="fixed inset-x-0 bottom-0 z-50 p-4"
    >
      <div className="max-w-3xl mx-auto max-h-[85vh] overflow-y-auto rounded-2xl bg-slate-900 text-gray-300 ring-1 ring-white/10 shadow-2xl p-5 md:p-6">
        <p className="text-sm leading-relaxed">
          {strings?.consentMessage}
          {privacyPolicy && strings?.privacyPolicy && (
            <>
              {" "}
              <a href={privacyPolicy} className="text-indigo-300 underline hover:text-indigo-200">
                {strings.privacyPolicy}
              </a>
            </>
          )}
        </p>

        <div id="cookie-consent-choices" hidden>
          <ul className="mt-5 divide-y divide-white/10 border-y border-white/10">
            <li className="flex items-start gap-3 py-3">
              <input type="checkbox" id="consent-necessary" checked disabled className="mt-1 h-4 w-4 accent-indigo-500" />
              <label htmlFor="consent-necessary" className="flex-1 text-sm">
                <span className="font-medium text-white">{strings?.consentNecessary}</span>
                {strings?.alwaysOn && <span className="ms-2 text-xs text-gray-400">{strings.alwaysOn}</span>}
                {strings?.consentNecessaryHint && (
                  <span className="block text-gray-400">{strings.consentNecessaryHint}</span>
                )}
              </label>
            </li>
            {CONSENT_CATEGORIES.map((category) => {
              const [name, hint] = CATEGORY_TEXT[category];
              return (
                <li key={category} className="flex items-start gap-3 py-3">
                  <input
                    type="checkbox"
                    id={`consent-${category}`}
                    value={category}
                    className="mt-1 h-4 w-4 accent-indigo-500"
                  />
                  <label htmlFor={`consent-${category}`} className="flex-1 text-sm">
                    <span className="font-medium text-white">{strings?.[name]}</span>
                    {strings?.[hint] && <span className="block text-gray-400">{strings[hint]}</span>}
                  </label>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Rejecting is as easy as accepting: the same size, side by side. */}
        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            id="cookie-consent-choose"
            aria-controls="cookie-consent-choices"
            aria-expanded="false"
            className={`${buttonClass} me-auto text-gray-300 hover:text-white underline underline-offset-4`}
          >
            {strings?.consentChoose}
          </button>
          <button type="button" id="cookie-consent-save" hidden className={`${buttonClass} bg-white/10 text-white hover:bg-white/20`}>
            {strings?.consentSave}
          </button>
          <button type="button" id="cookie-consent-reject" className={`${buttonClass} bg-white/10 text-white hover:bg-white/20`}>
            {strings?.consentRejectAll}
          </button>
          <button type="button" id="cookie-consent-accept" className={`${buttonClass} bg-indigo-600 text-white hover:bg-indigo-500`}>
            {strings?.consentAcceptAll}
          </button>
        </div>
      </div>

      <Script
        id="cookie-consent-script"
        options={{ ...consentOptions(), categories: [...CONSENT_CATEGORIES], google: GOOGLE_CONSENT_TYPES }}
      >
        {(
          gDom: GDom,
          options: ConsentOptions & { categories: string[]; google: Record<string, string[]> },
        ) => {
          const win = gDom as GDom & {
            streakConsent?: StreakConsent;
            gtag?: (...args: unknown[]) => void;
            streakConsentClicks?: boolean;
          };
          // Elements are looked up on each use: after a navigation they are the new page's.
          const el = (id: string) => document.getElementById(id);
          const boxes = () =>
            options.categories
              .map((category) => el(`consent-${category}`))
              .filter((box): box is HTMLInputElement => box instanceof HTMLInputElement);

          // The allowed categories; null while the visitor hasn't chosen (or chose under an older version).
          const read = (): string[] | null => {
            const [version, ...allowed] = (gDom.getCookie(options.cookie) ?? "").split(".");
            return version === String(options.version) ? allowed : null;
          };

          const showChoices = (open: boolean) => {
            const choices = el("cookie-consent-choices");
            const choose = el("cookie-consent-choose");
            const save = el("cookie-consent-save");
            if (choices) choices.hidden = !open;
            if (save) save.hidden = !open;
            if (choose) {
              choose.hidden = open;
              choose.setAttribute("aria-expanded", String(open));
            }
            if (open) boxes()[0]?.focus();
          };

          const show = (withChoices: boolean) => {
            const banner = el("cookie-consent");
            if (!banner) return;
            const allowed = read() ?? [];
            boxes().forEach((box) => { box.checked = allowed.includes(box.value); });
            banner.hidden = false;
            showChoices(withChoices);
          };

          const decide = (allowed: string[]) => {
            gDom.setCookie(options.cookie, [options.version, ...allowed].join("."), options.days);
            const banner = el("cookie-consent");
            if (banner) banner.hidden = true;
            // Google tags follow the choice (Consent Mode; the layout set the defaults).
            if (typeof win.gtag === "function") {
              const update: Record<string, string> = {};
              options.categories.forEach((category) =>
                (options.google[category] ?? []).forEach((type) => {
                  update[type] = allowed.includes(category) ? "granted" : "denied";
                }),
              );
              win.gtag("consent", "update", update);
            }
            gDom.dispatchEvent(new CustomEvent(options.event, { detail: allowed }));
          };

          win.streakConsent = {
            has: (category) => (read() ?? []).includes(category),
            grant: (category) => decide([...new Set([...(read() ?? []), category])]),
            open: () => show(true),
          };

          el("cookie-consent-accept")?.addEventListener("click", () => decide(options.categories));
          el("cookie-consent-reject")?.addEventListener("click", () => decide([]));
          el("cookie-consent-choose")?.addEventListener("click", () => showChoices(true));
          el("cookie-consent-save")?.addEventListener("click", () =>
            decide(boxes().filter((box) => box.checked).map((box) => box.value)),
          );

          // Any [data-cookie-settings] link opens the banner, wherever it is and whenever it loads
          // (the footer loads after the page). Added once.
          if (!win.streakConsentClicks) {
            win.streakConsentClicks = true;
            document.addEventListener("click", (event) => {
              const target = event.target instanceof Element ? event.target.closest("[data-cookie-settings]") : null;
              if (!target) return;
              event.preventDefault();
              win.streakConsent?.open();
            });
          }

          if (!read()) show(false);
        }}
      </Script>
    </section>
  );
};

export default CookieConsent;
