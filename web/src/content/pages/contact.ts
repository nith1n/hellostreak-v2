// Data only: the reset command in studio builds the Contact document from this file.
// The locations and contacts shown here come from Site settings (src/content/site.ts).
import { definePage } from "../definePage";

export const contact = definePage({
  PageHead: {
    title: { "en-ae": "Hello Streak — Contact", "ar-ae": "Hello Streak — تواصل معنا" },
    description: {
      "en-ae": "Where to find us and how to reach us.",
      "ar-ae": "أين تجدنا وكيف تتواصل معنا.",
    },
  },

  Locations: {
    heading: { "en-ae": "Visit us", "ar-ae": "زُرنا" },
  },

  MapEmbed: {
    location: "dubai-office",
  },
});
