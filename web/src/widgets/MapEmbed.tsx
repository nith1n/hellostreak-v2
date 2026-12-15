import { Script, type GDom } from "streak-forge/components";
import { MapPinIcon } from "../common/icons";
import type { WidgetData } from "../content/defineWidget";
import { DEFAULT_LOCALE, htmlLang } from "../content/locales";
import { fill } from "../content/strings";
import type definition from "../content/widgets/mapEmbed";
import { consentOptions, type ConsentOptions } from "../integrations/consent";
import { directionsUrl, mapEmbedUrl } from "../integrations/maps";
import { findLocation } from "../lib/site";
import type { SiteCommon } from "../lib/siteCommon";

type MapEmbedProps = { data?: WidgetData<typeof definition>; common?: Partial<SiteCommon> };

// A Google map of one location from Site settings, as an iframe the browser loads only when it is
// near the screen. With GOOGLE_MAPS_API_KEY it uses the Maps Embed API.
// With the cookie banner on (COOKIE_CONSENT), Google is a third party that sets cookies: the iframe
// has no address until the visitor allows embeds, in the banner or with the map's Load map button.
const MapEmbed = (props: MapEmbedProps) => {
  // No data: removed from the page since the sitemap was made.
  if (!props?.data) return null;
  const location = findLocation(props?.common?.site, props?.data?.location);
  if (!location) return null;
  const idSuffix = props?.data?.idSuffix ?? "";
  const heading = props?.data?.heading;
  const strings = props?.common?.strings;
  const lang = htmlLang(props?.common?.locale ?? DEFAULT_LOCALE);
  const src = mapEmbedUrl(location, {
    zoom: props?.data?.zoom,
    lang,
    key: props?.common?.integrations?.maps?.googleKey,
  });
  const waits = props?.common?.integrations?.consent?.banner ?? false;

  return (
    <section id={`map${idSuffix}`} className="py-20 px-6 bg-white">
      <div className="max-w-6xl mx-auto">
        {heading && (
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 tracking-tight mb-10 text-center">{heading}</h2>
        )}
        <div className="relative aspect-[4/3] md:aspect-[21/9] rounded-2xl overflow-hidden border border-gray-100 shadow-xs bg-gray-100">
          <iframe
            id={`map-frame${idSuffix}`}
            src={waits ? undefined : src}
            data-src={waits ? src : undefined}
            title={strings?.mapOf ? fill(strings.mapOf, { name: location.name }) : location.name}
            className="w-full h-full border-0"
            loading="lazy"
            // Google checks a key's allowed sites against the page's address.
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
          {waits && (
            <div
              id={`map-consent${idSuffix}`}
              className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center bg-gray-100"
            >
              {strings?.mapConsent && <p className="max-w-sm text-sm text-gray-600">{strings.mapConsent}</p>}
              <button
                type="button"
                id={`map-load${idSuffix}`}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-gray-700 ring-1 ring-inset ring-gray-200 hover:text-indigo-700 hover:ring-indigo-300 transition-colors"
              >
                <MapPinIcon />
                {strings?.loadMap}
              </button>
            </div>
          )}
        </div>
        {waits && (
          <Script id={`map-embed-script${idSuffix}`} options={{ ...consentOptions(), idSuffix }}>
            {(gDom: GDom, options: ConsentOptions & { idSuffix: string }) => {
              const frame = document.getElementById(`map-frame${options.idSuffix}`);
              if (!(frame instanceof HTMLIFrameElement)) return;
              const allowed = () => {
                const [version, ...categories] = (gDom.getCookie(options.cookie) ?? "").split(".");
                return version === String(options.version) && categories.includes("embeds");
              };
              const onConsent = (event: Event) => {
                if ((event as CustomEvent<string[]>).detail?.includes("embeds")) load();
              };
              const load = () => {
                if (!frame.getAttribute("src") && frame.dataset.src) frame.src = frame.dataset.src;
                document.getElementById(`map-consent${options.idSuffix}`)?.remove();
                gDom.removeEventListener(options.event, onConsent);
              };
              if (allowed()) {
                load();
                return;
              }
              gDom.addEventListener(options.event, onConsent);
              // Loads the map and remembers that the visitor allows embeds (the banner's choice too).
              document.getElementById(`map-load${options.idSuffix}`)?.addEventListener("click", () => {
                const consent = (gDom as GDom & { streakConsent?: { grant: (category: string) => void } }).streakConsent;
                consent?.grant("embeds");
                load();
              });
            }}
          </Script>
        )}
        {strings?.getDirections && (
          <p className="mt-4 text-sm">
            <a
              href={directionsUrl(location)}
              aria-label={
                strings.directionsTo
                  ? [fill(strings.directionsTo, { name: location.name }), strings.newTab].filter(Boolean).join(" ")
                  : undefined
              }
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-indigo-600 hover:text-indigo-800"
            >
              {strings.getDirections} <span aria-hidden="true" className="inline-block rtl:rotate-180">→</span>
            </a>
          </p>
        )}
      </div>
    </section>
  );
};

export default MapEmbed;
