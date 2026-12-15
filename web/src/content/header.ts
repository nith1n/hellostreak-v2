// The site header (HelloNav) on every page: its fields, and its content in code.
// Data only: Studio builds the Header schema, and its reset command the Header document, from this file.
import { defineWidget, type Content, type Data } from "./defineWidget";

export const headerDefinition = defineWidget({
  name: "header",
  fields: {
    logo: { type: "image", localized: false, description: "The same in every locale." },
    name: { type: "string", description: "The site's name, next to the logo." },
    links: {
      type: "list",
      of: {
        label: { type: "string", required: true },
        href: { type: "url", required: true, description: 'A page ("/contact"), a section ("#features") or a full URL.' },
      },
    },
    cta: { type: "link", description: "The button after the links." },
  },
});

/** The header in one locale, as HelloNav and HelloFooter get it. */
export type HeaderData = Partial<Data<typeof headerDefinition.fields>>;

/** The header with every locale's values. */
export type HeaderContent = Partial<Content<typeof headerDefinition.fields>>;

export const header: HeaderContent = {
  // No alt text: the site's name is next to it.
  logo: { src: "/images/streak-logo.svg" },
  name: "Streak.js",
  links: [
    { id: "home", label: { "en-ae": "Home", "ar-ae": "الرئيسية" }, href: "/" },
    { id: "contact", label: { "en-ae": "Contact", "ar-ae": "تواصل معنا" }, href: "/contact" },
    { id: "github", label: "GitHub", href: "#" },
  ],
  cta: { label: { "en-ae": "Star on GitHub ★", "ar-ae": "★ أضف نجمة على GitHub" }, href: "#" },
};
