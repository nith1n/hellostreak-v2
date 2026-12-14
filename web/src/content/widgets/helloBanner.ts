import { defineWidget } from "../defineWidget";

export default defineWidget({
  name: "helloBanner",
  fields: {
    badge: { type: "string", description: "A short label above the heading." },
    heading: { type: "string", required: true },
    subheading: { type: "text" },
    cta: { type: "link", description: "The button." },
    backgroundImage: { type: "image" },
    accentColor: { type: "color" },
    animationMs: {
      type: "number",
      description: "Fade-in time in milliseconds.",
    },
  },
  defaults: { accentColor: "#818cf8", animationMs: 700 },
});
