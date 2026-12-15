import { defineWidget } from "../defineWidget";

// A Google map of one location from Site settings. Without GOOGLE_MAPS_API_KEY it uses Google's
// keyless embed; see docs/integrations.md.
export default defineWidget({
  name: "mapEmbed",
  fields: {
    heading: { type: "string" },
    location: {
      type: "string",
      localized: false,
      description: "A location's key from Site settings, such as dubai-office. Empty: the first location.",
    },
    zoom: { type: "number", description: "1 (the world) to 21 (a building)." },
  },
  defaults: { zoom: 15 },
});
