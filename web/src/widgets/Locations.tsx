import type { WidgetData } from "../content/defineWidget";
import type { Location } from "../content/site";
import type definition from "../content/widgets/locations";
import { PhoneIcon, MailIcon, MapPinIcon, WhatsAppIcon } from "../common/icons";
import { fill } from "../content/strings";
import { directionsUrl, mailtoHref, telHref, whatsappHref } from "../integrations/maps";
import { emailOf, findLocation, phoneOf, whatsappOf } from "../lib/site";
import type { SiteCommon } from "../lib/siteCommon";

type LocationsProps = { data?: WidgetData<typeof definition>; common?: Partial<SiteCommon> };

const buttonClass = "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors";
const neutralClass = "bg-white text-gray-700 ring-1 ring-inset ring-gray-200 hover:ring-indigo-300 hover:text-indigo-700";

// A card per location from Site settings: the widget's keys in their order, else every location.
// Each has its address, buttons to call, WhatsApp and email (the location's own, else the site's)
// and a button with directions in Google Maps. Links only: no JavaScript on the page.
const Locations = (props: LocationsProps) => {
  // No data: removed from the page since the sitemap was made.
  if (!props?.data) return null;
  const site = props?.common?.site;
  const keys = props?.data?.locations ?? [];
  const locations = (keys.length > 0 ? keys.map((key) => findLocation(site, key)) : (site?.locations ?? [])).filter(
    (location): location is Location => !!location,
  );
  if (locations.length === 0) return null;

  const idSuffix = props?.data?.idSuffix ?? "";
  const heading = props?.data?.heading;
  const strings = props?.common?.strings;
  // Screen readers say a link opens in a new tab.
  const newTab = strings?.newTab ? <span className="sr-only"> {strings.newTab}</span> : null;

  return (
    <section id={`locations${idSuffix}`} className="py-20 px-6 bg-gray-50">
      <div className="max-w-6xl mx-auto">
        {heading && (
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 tracking-tight mb-10 text-center">{heading}</h2>
        )}
        <div className={locations.length > 1 ? "grid gap-8 md:grid-cols-2" : "max-w-2xl mx-auto"}>
          {locations.map((location) => {
            const phone = phoneOf(site, location);
            const whatsapp = whatsappOf(site, location);
            const email = emailOf(site, location);
            return (
              <article
                key={location.key}
                data-location={location.key}
                className="rounded-2xl border border-gray-100 bg-white p-6 md:p-8 shadow-xs flex flex-col gap-6"
              >
                <h3 className="text-xl font-bold text-gray-900">{location.name}</h3>

                <address className="not-italic whitespace-pre-line text-gray-600 leading-relaxed">
                  {location.address}
                </address>

                {(phone || whatsapp || email) && (
                  <div className="flex flex-wrap gap-2">
                    {phone && (
                      <a href={telHref(phone)} className={`${buttonClass} ${neutralClass}`}>
                        <PhoneIcon />
                        {strings?.call && <span className="sr-only">{strings.call}</span>}
                        {/* Numbers read left to right on Arabic pages too. */}
                        <span dir="ltr">{phone}</span>
                      </a>
                    )}
                    {whatsapp && strings?.whatsapp && (
                      <a
                        href={whatsappHref(whatsapp)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${buttonClass} bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200 hover:bg-emerald-100`}
                      >
                        <WhatsAppIcon className="w-4 h-4 text-emerald-600" />
                        {strings.whatsapp}
                        {newTab}
                      </a>
                    )}
                    {email && strings?.email && (
                      <a href={mailtoHref(email)} className={`${buttonClass} ${neutralClass}`}>
                        <MailIcon />
                        {strings.email}
                      </a>
                    )}
                  </div>
                )}

                {strings?.getDirections && (
                  <a
                    href={directionsUrl(location)}
                    // Several cards each have this button: say which location it is for.
                    aria-label={
                      strings.directionsTo
                        ? [fill(strings.directionsTo, { name: location.name }), strings.newTab].filter(Boolean).join(" ")
                        : undefined
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${buttonClass} mt-auto self-start bg-indigo-600 text-white hover:bg-indigo-500`}
                  >
                    <MapPinIcon />
                    {strings.getDirections}
                    {newTab}
                  </a>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Locations;
