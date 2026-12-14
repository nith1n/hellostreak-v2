// The site footer (HelloFooter) on every page: its fields, and its content in code.
// Data only: Studio builds the Footer schema, and its reset command the Footer document, from this file.
import { defineWidget, type Content, type Data } from "./defineWidget";

export const footerDefinition = defineWidget({
  name: "footer",
  fields: {
    logo: { type: "image", localized: false, description: "The same in every locale." },
    name: { type: "string", description: "The site's name, next to the logo." },
    tagline: { type: "string" },
    copyright: { type: "string", description: "{year} becomes the current year." },
    builtWith: { type: "string", description: 'Shown as "Built with …".' },
  },
});

/** The footer in one locale, as HelloNav and HelloFooter get it. */
export type FooterData = Partial<Data<typeof footerDefinition.fields>>;

/** The footer with every locale's values. */
export type FooterContent = Partial<Content<typeof footerDefinition.fields>>;

export const footer: FooterContent = {
  // No alt text: the site's name is next to it.
  logo: { src: "/images/streak-logo.svg" },
  name: "Streak.js",
  tagline: { "en-ae": "The React static site generator.", "ar-ae": "مولّد المواقع الثابتة لـ React." },
  copyright: "© {year} Streak.js.",
  builtWith: "streak-forge",
};
