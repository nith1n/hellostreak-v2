// The business behind the site, entered once: its name, contacts, locations and social links.
// Widgets such as a map or a locations card read it as props.common.site, and pick a location by
// its key; PageHead turns it into structured data for search engines. Data only: Studio builds the
// Site settings schema, and its reset command the document, from this file.
import { defineWidget, type Content, type Data } from "./defineWidget";

export const siteDefinition = defineWidget({
  name: "site",
  fields: {
    name: { type: "string", description: "The business's name, for search engines and the widgets that show it." },
    email: { type: "string", localized: false, description: "A location's own email replaces it there." },
    phone: {
      type: "string",
      localized: false,
      description: 'With the country code: "+971 4 123 4567". A location\'s own phone replaces it there.',
    },
    whatsapp: {
      type: "string",
      localized: false,
      description: 'The WhatsApp number, digits only with the country code: "971501234567". A location\'s own number replaces it there.',
    },
    whatsappButton: {
      type: "boolean",
      description: "Show a WhatsApp chat button in the corner of every page. Needs a WhatsApp number.",
    },
    whatsappMessage: {
      type: "text",
      description: "Typed in the chat when the WhatsApp button opens it, for the visitor to send. Empty: none.",
    },
    whatsappLocation: {
      type: "string",
      localized: false,
      description: "The WhatsApp button uses this location's number (its key). Empty: the site's number, else the first location's.",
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
        whatsapp: { type: "string", localized: false, description: "This location's WhatsApp number, if not the site's." },
        email: { type: "string", localized: false, description: "This location's email, if not the site's." },
      },
    },
    privacyPolicy: {
      type: "url",
      description: 'The privacy policy page ("/privacy") or URL, linked from the footer and the cookie banner.',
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
  whatsapp: "971500000000",
  whatsappButton: true,
  whatsappMessage: {
    "en-ae": "Hello! I have a question about your services.",
    "ar-ae": "مرحبًا! لدي سؤال عن خدماتكم.",
  },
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
    },
    {
      id: "abu-dhabi-office",
      key: "abu-dhabi-office",
      name: { "en-ae": "Abu Dhabi office", "ar-ae": "مكتب أبوظبي" },
      address: {
        "en-ae": "Al Maryah Island, Abu Dhabi, UAE",
        "ar-ae": "جزيرة الماريه، أبوظبي، الإمارات",
      },
      lat: 24.5007,
      lng: 54.3893,
      phone: "+971 2 000 0000",
      email: "abudhabi@example.com",
    },
  ],
  socials: [
    { id: "instagram", network: "instagram", url: "https://www.instagram.com/" },
    { id: "linkedin", network: "linkedin", url: "https://www.linkedin.com/" },
  ],
};
