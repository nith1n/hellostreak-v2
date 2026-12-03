// The site footer (HelloFooter) on every page: its fields, and its content in code.
// Data only: Studio builds the Footer schema, and its reset command the Footer document, from this file.
import { defineWidget, type Data } from "./defineWidget";

export const footerDefinition = defineWidget({
  name: "footer",
  fields: {
    logo: { type: "image" },
    logoAlt: { type: "string" },
    tagline: { type: "string" },
    copyright: { type: "string", description: "{year} becomes the current year." },
    builtWith: { type: "string", description: 'Shown as "Built with …".' },
  },
});

export type FooterData = Partial<Data<typeof footerDefinition.fields>>;

export const footer: FooterData = {
  logo: "/images/streak-logo.svg",
  logoAlt: "Streak.js",
  tagline: "The React static site generator.",
  copyright: "© {year} Streak.js.",
  builtWith: "streak-forge",
};
