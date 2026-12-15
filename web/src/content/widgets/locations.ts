import { defineWidget } from "../defineWidget";

// A card per location from Site settings: address, phone, WhatsApp and email, and directions in
// the maps apps.
export default defineWidget({
  name: "locations",
  fields: {
    heading: { type: "string" },
    locations: {
      type: "strings",
      localized: false,
      description: "Keys of locations from Site settings, in the order to show them. Empty: every location.",
    },
  },
});
