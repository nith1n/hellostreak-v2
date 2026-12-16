// Google Maps and the links that open a place in a maps or contact app: URLs only, built at render
// time. Maps are iframes: with a key, the Maps Embed API (free, no usage limit); without one, the
// keyless embed. Neither needs JavaScript on the page.

export interface Place {
  lat: number;
  lng: number;
}

export interface MapOptions {
  /** 1 (the world) to 21 (a building); 15 without one. */
  zoom?: number;
  /** The map's own labels: an HTML lang such as "ar-AE". */
  lang?: string;
  /** A Google Maps API key with the Maps Embed API on; the keyless embed without one. */
  key?: string;
}

export const DEFAULT_ZOOM = 15;

const query = (values: Record<string, string | number | undefined>) =>
  new URLSearchParams(
    Object.entries(values).flatMap(([name, value]) => (value === undefined || value === "" ? [] : [[name, String(value)]])),
  ).toString();

const zoomOf = (zoom?: number) => Math.min(21, Math.max(1, Math.round(zoom ?? DEFAULT_ZOOM)));

/** The URL of an iframe showing a map with a pin on the place. */
export const mapEmbedUrl = ({ lat, lng }: Place, { zoom, lang, key }: MapOptions = {}): string => {
  const q = `${lat},${lng}`;
  return key
    ? `https://www.google.com/maps/embed/v1/place?${query({ key, q, zoom: zoomOf(zoom), language: lang })}`
    : `https://maps.google.com/maps?${query({ q, z: zoomOf(zoom), hl: lang, output: "embed" })}`;
};

/** Directions to a place in Google Maps. */
export const directionsUrl = ({ lat, lng }: Place): string =>
  `https://www.google.com/maps/dir/?${query({ api: 1, destination: `${lat},${lng}` })}`;

/** A link that calls a phone number written for people: "+971 4 123 4567" → "tel:+97141234567". */
export const telHref = (phone: string): string => `tel:${phone.replace(/[^\d+]/g, "")}`;

/** A WhatsApp chat with a number: "+971 50-123 4567" → "https://wa.me/971501234567". */
/** A chat with the number in WhatsApp, with a message typed in when given. */
export const whatsappHref = (number: string, text?: string): string =>
  `https://wa.me/${number.replace(/\D/g, "")}${text?.trim() ? `?${new URLSearchParams({ text: text.trim() })}` : ""}`;

export const mailtoHref = (email: string): string => `mailto:${email.trim()}`;
