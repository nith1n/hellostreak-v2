import type { WidgetData } from "../content/defineWidget";
import { DEFAULT_LOCALE, htmlLang } from "../content/locales";
import { fill } from "../content/strings";
import type definition from "../content/widgets/mapEmbed";
import { directionsUrl, mapEmbedUrl } from "../integrations/maps";
import { findLocation } from "../lib/site";
import type { SiteCommon } from "../lib/siteCommon";

type MapEmbedProps = { data?: WidgetData<typeof definition>; common?: Partial<SiteCommon> };

// A Google map of one location from Site settings, as an iframe the browser loads only when it is
// near the screen: no JavaScript on the page. With GOOGLE_MAPS_API_KEY it uses the Maps Embed API.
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

  return (
    <section id={`map${idSuffix}`} className="py-20 px-6 bg-white">
      <div className="max-w-6xl mx-auto">
        {heading && (
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 tracking-tight mb-10 text-center">{heading}</h2>
        )}
        <div className="aspect-[4/3] md:aspect-[21/9] rounded-2xl overflow-hidden border border-gray-100 shadow-xs bg-gray-100">
          <iframe
            src={src}
            title={strings?.mapOf ? fill(strings.mapOf, { name: location.name }) : location.name}
            className="w-full h-full border-0"
            loading="lazy"
            // Google checks a key's allowed sites against the page's address.
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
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
