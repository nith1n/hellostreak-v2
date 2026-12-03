// The site header (HelloNav) on every page: its fields, and its content in code.
// Data only: Studio builds the Header schema, and its reset command the Header document, from this file.
import { defineWidget, type Data } from "./defineWidget";

export const headerDefinition = defineWidget({
  name: "header",
  fields: {
    logo: { type: "image" },
    logoAlt: { type: "string" },
    links: {
      type: "list",
      of: {
        label: { type: "string", required: true },
        href: { type: "string", required: true },
      },
    },
    cta: { type: "link", description: "The button after the links." },
  },
});

export type HeaderData = Partial<Data<typeof headerDefinition.fields>>;

export const header: HeaderData = {
  logo: "/images/streak-logo.svg",
  logoAlt: "Streak.js",
  links: [
    { id: "home", label: "Home", href: "/" },
    { id: "docs", label: "Docs", href: "/docs" },
    { id: "about", label: "About", href: "/about" },
    { id: "github", label: "GitHub", href: "#" },
  ],
  cta: { label: "Star on GitHub ★", href: "#" },
};
