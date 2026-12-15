// Text widgets show that isn't content of one widget: labels, screen-reader text and small hints,
// in every locale. Widgets read it as props.common.strings, in the page's locale. Data only:
// Studio builds the Site strings schema, and its reset command the document, from this file.
import { defineWidget, type Content, type Data } from "./defineWidget";

export const stringsDefinition = defineWidget({
  name: "strings",
  fields: {
    menuToggle: { type: "string", description: "Read by screen readers on the menu button." },
    languages: { type: "string", description: "Read by screen readers on the language switcher." },
    scrollHint: { type: "string", description: "Under the banner." },
    builtWith: { type: "string", description: 'In the footer, before the "built with" name.' },
    panelNotLoaded: { type: "string", description: "The Dynamic demo, before its panel loads." },
    loadPanel: { type: "string", description: "The Dynamic demo's button." },
    loading: { type: "string", description: "While something loads." },
    panelTitle: { type: "string", description: "The Dynamic demo panel's title." },
    panelLoaded: { type: "string", description: "The Dynamic demo, once its panel loaded." },
    serverCount: { type: "string", description: "The Dynamic demo panel. {count} becomes the number." },
    getDirections: { type: "string", description: "The directions button in Locations and the link under a map." },
    directionsTo: { type: "string", description: "Read by screen readers on a directions link. {name} becomes the location's name." },
    newTab: { type: "string", description: "Read by screen readers after a link that opens in a new tab." },
    mapOf: { type: "string", description: "Read by screen readers on a map. {name} becomes the location's name." },
    call: { type: "string", description: "Read by screen readers before a phone number in Locations." },
    whatsapp: { type: "string", description: "The WhatsApp button in Locations." },
    email: { type: "string", description: "The email button in Locations." },
  },
});

/** The strings in one locale, as widgets get them. */
export type StringsData = Partial<Data<typeof stringsDefinition.fields>>;

/** The strings with every locale's values. */
export type StringsContent = Partial<Content<typeof stringsDefinition.fields>>;

export const strings: StringsContent = {
  menuToggle: { "en-ae": "Toggle menu", "ar-ae": "إظهار القائمة أو إخفاؤها" },
  languages: { "en-ae": "Language", "ar-ae": "اللغة" },
  scrollHint: { "en-ae": "scroll", "ar-ae": "مرّر للأسفل" },
  builtWith: { "en-ae": "Built with", "ar-ae": "بُني باستخدام" },
  panelNotLoaded: { "en-ae": "Panel not loaded yet", "ar-ae": "لم تُحمَّل اللوحة بعد" },
  loadPanel: { "en-ae": "Load panel", "ar-ae": "حمّل اللوحة" },
  loading: { "en-ae": "Loading…", "ar-ae": "جارٍ التحميل…" },
  panelTitle: { "en-ae": "Dynamic panel", "ar-ae": "لوحة ديناميكية" },
  panelLoaded: {
    "en-ae": "Panel loaded — Script options resolved correctly",
    "ar-ae": "حُمّلت اللوحة — وصلت خيارات Script بشكل صحيح",
  },
  serverCount: { "en-ae": "Server count: {count}", "ar-ae": "العدد من الخادم: {count}" },
  getDirections: { "en-ae": "Get directions", "ar-ae": "احصل على الاتجاهات" },
  directionsTo: { "en-ae": "Get directions to {name}", "ar-ae": "احصل على الاتجاهات إلى {name}" },
  newTab: { "en-ae": "(opens in a new tab)", "ar-ae": "(يُفتح في علامة تبويب جديدة)" },
  mapOf: { "en-ae": "Map of {name}", "ar-ae": "خريطة {name}" },
  call: { "en-ae": "Call", "ar-ae": "اتصل" },
  whatsapp: { "en-ae": "WhatsApp", "ar-ae": "واتساب" },
  email: { "en-ae": "Email", "ar-ae": "البريد الإلكتروني" },
};

/** A string with its {placeholders} filled in: fill("Server count: {count}", { count: "128" }). */
export const fill = (text: string, values: Record<string, string | number>): string =>
  text.replace(/\{(\w+)\}/g, (match, name: string) => (name in values ? String(values[name]) : match));
