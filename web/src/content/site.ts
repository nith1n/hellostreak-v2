// The business behind the site, entered once: its name, contacts, locations and social links.
// Widgets such as a map or a locations card read it as props.common.site, and pick a location by
// its key; PageHead turns it into structured data for search engines. Data only: Studio builds the
// Site settings schema, and its reset command the document, from this file.
import { defineWidget, type Content, type Data } from "./defineWidget";

/** The days a location's hours can name, in the order they are shown. */
export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Day = (typeof DAYS)[number];

export const siteDefinition = defineWidget({
  name: "site",
  fields: {
    name: { type: "string", description: "The business's name, for search engines and the widgets that show it." },
    email: { type: "string", localized: false },
    phone: {
      type: "string",
      localized: false,
      description: 'With the country code: "+971 4 123 4567". A location\'s own phone replaces it there.',
    },
    whatsapp: {
      type: "string",
      localized: false,
      description: 'The WhatsApp number, digits only with the country code: "97141234567".',
    },
    timeZone: {
      type: "string",
      localized: false,
      description: 'The locations\' time zone, for "Open now": "Asia/Dubai".',
    },
    locations: {
      type: "list",
      of: {
        key: {
          type: "string",
          localized: false,
          required: true,
          description: 'How widgets name this location: lower case, no spaces ("dubai-office"). Changing it breaks widgets that use it.',
        },
        name: { type: "string", required: true },
        address: { type: "text", required: true, description: "As it is written on an envelope." },
        lat: { type: "number", required: true, description: "Latitude, such as 25.1972 (right-click the place in Google Maps)." },
        lng: { type: "number", required: true, description: "Longitude, such as 55.2744." },
        phone: { type: "string", localized: false, description: "This location's phone, if not the site's." },
        hours: {
          type: "list",
          description: "Opening hours. A day that isn't in any row is closed.",
          of: {
            opens: { type: "string", localized: false, required: true, description: '24-hour time: "09:00".' },
            closes: { type: "string", localized: false, required: true, description: '24-hour time: "18:00".' },
            days: {
              type: "strings",
              localized: false,
              required: true,
              description: `The days with these hours: ${DAYS.join(", ")}.`,
            },
          },
        },
      },
    },
    socials: {
      type: "list",
      of: {
        network: { type: "string", localized: false, required: true, description: 'Such as "instagram", "linkedin", "x".' },
        url: { type: "url", required: true },
      },
    },
  },
});

/** The site settings in one locale, as widgets get them. */
export type SiteData = Partial<Data<typeof siteDefinition.fields>>;

/** One location in one locale. */
export type Location = NonNullable<SiteData["locations"]>[number];

/** The site settings with every locale's values. */
export type SiteContent = Partial<Content<typeof siteDefinition.fields>>;

// Example data: replace it with the project's own.
export const site: SiteContent = {
  name: { "en-ae": "Streak.js", "ar-ae": "ستريك" },
  email: "hello@example.com",
  phone: "+971 4 000 0000",
  whatsapp: "97140000000",
  timeZone: "Asia/Dubai",
  locations: [
    {
      id: "dubai-office",
      key: "dubai-office",
      name: { "en-ae": "Dubai office", "ar-ae": "مكتب دبي" },
      address: {
        "en-ae": "1 Sheikh Mohammed bin Rashid Blvd, Downtown Dubai, Dubai, UAE",
        "ar-ae": "١ بوليفارد الشيخ محمد بن راشد، وسط مدينة دبي، دبي، الإمارات",
      },
      lat: 25.1972,
      lng: 55.2744,
      hours: [
        { id: "weekdays", days: ["mon", "tue", "wed", "thu", "fri"], opens: "09:00", closes: "18:00" },
        { id: "saturday", days: ["sat"], opens: "10:00", closes: "14:00" },
      ],
    },
  ],
  socials: [
    { id: "instagram", network: "instagram", url: "https://www.instagram.com/" },
    { id: "linkedin", network: "linkedin", url: "https://www.linkedin.com/" },
  ],
};
