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
    consentLabel: { type: "string", description: "Read by screen readers on the cookie banner." },
    consentMessage: { type: "string", description: "The cookie banner's text." },
    consentAcceptAll: { type: "string", description: "The cookie banner's button that allows everything." },
    consentRejectAll: { type: "string", description: "The cookie banner's button that allows only necessary cookies." },
    consentChoose: { type: "string", description: "The cookie banner's button that shows each kind of cookie." },
    consentSave: { type: "string", description: "The cookie banner's button that saves the visitor's choices." },
    consentNecessary: { type: "string", description: "Cookies the site needs, in the cookie banner." },
    consentNecessaryHint: { type: "string", description: "Under Necessary in the cookie banner." },
    consentEmbeds: { type: "string", description: "Maps, videos and other embedded content, in the cookie banner." },
    consentEmbedsHint: { type: "string", description: "Under the embeds choice in the cookie banner." },
    consentAnalytics: { type: "string", description: "The analytics choice in the cookie banner." },
    consentAnalyticsHint: { type: "string", description: "Under the analytics choice in the cookie banner." },
    consentMarketing: { type: "string", description: "The marketing choice in the cookie banner." },
    consentMarketingHint: { type: "string", description: "Under the marketing choice in the cookie banner." },
    alwaysOn: { type: "string", description: "Next to Necessary in the cookie banner." },
    cookieSettings: { type: "string", description: "The footer link that opens the cookie banner again." },
    privacyPolicy: { type: "string", description: "The privacy policy link in the footer and the cookie banner." },
    mapConsent: { type: "string", description: "In place of a map until the visitor allows embeds." },
    loadMap: { type: "string", description: "The button that loads a map, and allows embeds." },
    formName: { type: "string", description: "The name field's label in forms." },
    formEmail: { type: "string", description: "The email field's label in forms." },
    formPhone: { type: "string", description: "The phone field's label in forms." },
    formMessage: { type: "string", description: "The message field's label in forms." },
    formOptional: { type: "string", description: "After the label of a field the visitor may leave empty." },
    formRequired: { type: "string", description: "Under a required field left empty." },
    formInvalidEmail: { type: "string", description: "Under an email field that isn't an email address." },
    formSending: { type: "string", description: "On a form's button while it sends." },
    formError: { type: "string", description: "When a form couldn't be sent." },
    whatsappChat: { type: "string", description: "Read by screen readers on the WhatsApp button in the corner of the page." },
    playVideo: { type: "string", description: "Read by screen readers on a video's play button. {title} becomes the video's title." },
    videoConsent: {
      type: "string",
      description: "On a video until the visitor allows embeds. {provider} becomes YouTube or Vimeo.",
    },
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
  consentLabel: { "en-ae": "Cookie consent", "ar-ae": "الموافقة على ملفات تعريف الارتباط" },
  consentMessage: {
    "en-ae": "We use cookies to show maps and videos and to understand how the site is used. Choose what to allow.",
    "ar-ae": "نستخدم ملفات تعريف الارتباط لعرض الخرائط ومقاطع الفيديو ولفهم كيفية استخدام الموقع. اختر ما تسمح به.",
  },
  consentAcceptAll: { "en-ae": "Accept all", "ar-ae": "قبول الكل" },
  consentRejectAll: { "en-ae": "Reject all", "ar-ae": "رفض الكل" },
  consentChoose: { "en-ae": "Choose", "ar-ae": "اختيار" },
  consentSave: { "en-ae": "Save choices", "ar-ae": "حفظ الاختيارات" },
  consentNecessary: { "en-ae": "Necessary", "ar-ae": "ضرورية" },
  consentNecessaryHint: {
    "en-ae": "Needed for the site to work, such as remembering this choice.",
    "ar-ae": "لازمة لعمل الموقع، مثل تذكّر هذا الاختيار.",
  },
  consentEmbeds: { "en-ae": "Maps and videos", "ar-ae": "الخرائط ومقاطع الفيديو" },
  consentEmbedsHint: {
    "en-ae": "Content from services such as Google Maps and YouTube, which may set their own cookies.",
    "ar-ae": "محتوى من خدمات مثل خرائط Google ويوتيوب، وقد تضع ملفات تعريف ارتباط خاصة بها.",
  },
  consentAnalytics: { "en-ae": "Analytics", "ar-ae": "التحليلات" },
  consentAnalyticsHint: {
    "en-ae": "Counts visits and what is read, so we can improve the site.",
    "ar-ae": "تحصي الزيارات وما يُقرأ، لنحسّن الموقع.",
  },
  consentMarketing: { "en-ae": "Marketing", "ar-ae": "التسويق" },
  consentMarketingHint: {
    "en-ae": "Measures our ads and makes them more relevant to you.",
    "ar-ae": "تقيس إعلاناتنا وتجعلها أكثر ملاءمة لك.",
  },
  alwaysOn: { "en-ae": "Always on", "ar-ae": "مفعّلة دائمًا" },
  cookieSettings: { "en-ae": "Cookie settings", "ar-ae": "إعدادات ملفات تعريف الارتباط" },
  privacyPolicy: { "en-ae": "Privacy policy", "ar-ae": "سياسة الخصوصية" },
  mapConsent: {
    "en-ae": "This map is from Google Maps, which may set cookies.",
    "ar-ae": "هذه الخريطة من خرائط Google، وقد تضع ملفات تعريف ارتباط.",
  },
  loadMap: { "en-ae": "Load map", "ar-ae": "تحميل الخريطة" },
  formName: { "en-ae": "Name", "ar-ae": "الاسم" },
  formEmail: { "en-ae": "Email", "ar-ae": "البريد الإلكتروني" },
  formPhone: { "en-ae": "Phone", "ar-ae": "الهاتف" },
  formMessage: { "en-ae": "Message", "ar-ae": "الرسالة" },
  formOptional: { "en-ae": "(optional)", "ar-ae": "(اختياري)" },
  formRequired: { "en-ae": "Please fill this in.", "ar-ae": "يُرجى تعبئة هذا الحقل." },
  formInvalidEmail: {
    "en-ae": "Please enter an email address, like name@example.com.",
    "ar-ae": "يُرجى إدخال بريد إلكتروني، مثل name@example.com.",
  },
  formSending: { "en-ae": "Sending…", "ar-ae": "جارٍ الإرسال…" },
  formError: {
    "en-ae": "Your message couldn't be sent. Please try again, or contact us another way.",
    "ar-ae": "تعذّر إرسال رسالتك. يُرجى المحاولة مرة أخرى، أو التواصل معنا بطريقة أخرى.",
  },
  whatsappChat: { "en-ae": "Chat with us on WhatsApp", "ar-ae": "تحدّث معنا على واتساب" },
  playVideo: { "en-ae": "Play video: {title}", "ar-ae": "تشغيل الفيديو: {title}" },
  videoConsent: {
    "en-ae": "Playing it loads the video from {provider}, which may set cookies.",
    "ar-ae": "يؤدي تشغيله إلى تحميل الفيديو من {provider}، وقد يضع ملفات تعريف ارتباط.",
  },
};

/** A string with its {placeholders} filled in: fill("Server count: {count}", { count: "128" }). */
export const fill = (text: string, values: Record<string, string | number>): string =>
  text.replace(/\{(\w+)\}/g, (match, name: string) => (name in values ? String(values[name]) : match));
