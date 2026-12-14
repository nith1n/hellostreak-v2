// The site header (HelloNav) on every page: its fields, and its content in code.
// Data only: Studio builds the Header schema, and its reset command the Header document, from this file.
import { defineWidget, type Content, type Data } from "./defineWidget";

export const headerDefinition = defineWidget({
  name: "header",
  fields: {
    logo: { type: "image", localized: false, description: "The same in every locale." },
    links: {
      type: "list",
      of: {
        label: { type: "string", required: true },
        href: { type: "url", required: true, description: 'A page ("/about"), a section ("#features") or a full URL.' },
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
  logo: { src: "/images/streak-logo.svg", alt: "Streak.js" },
  links: [
    { id: "home", label: { "en-ae": "Home", "ar-ae": "الرئيسية" }, href: "/" },
    { id: "docs", label: { "en-ae": "Docs", "ar-ae": "التوثيق" }, href: "/docs" },
    { id: "about", label: { "en-ae": "About", "ar-ae": "من نحن" }, href: "/about" },
    { id: "github", label: "GitHub", href: "#" },
  ],
  cta: { label: { "en-ae": "Star on GitHub ★", "ar-ae": "★ أضف نجمة على GitHub" }, href: "#" },
};
