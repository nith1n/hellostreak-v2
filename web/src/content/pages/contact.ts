// Data only: the reset command in studio builds the Contact document from this file.
// The locations and contacts shown here come from Site settings (src/content/site.ts).
import { definePage } from "../definePage";

export const contact = definePage({
  PageHead: {
    title: {
      "en-ae": "Hello Streak — Contact",
      "ar-ae": "Hello Streak — تواصل معنا",
    },
    description: {
      "en-ae": "Where to find us and how to reach us.",
      "ar-ae": "أين تجدنا وكيف تتواصل معنا.",
    },
  },

  ContactForm: {
    heading: { "en-ae": "Send us a message", "ar-ae": "أرسل لنا رسالة" },
    intro: {
      "en-ae":
        "Tell us what you need and we'll get back to you within one working day.",
      "ar-ae": "أخبرنا بما تحتاج إليه وسنرد عليك خلال يوم عمل واحد.",
    },
    askPhone: true,
    button: { "en-ae": "Send message", "ar-ae": "إرسال الرسالة" },
    thanks: {
      "en-ae": "Thank you! Your message is on its way, and we'll reply soon.",
      "ar-ae": "شكرًا لك! رسالتك في طريقها إلينا، وسنرد عليك قريبًا.",
    },
  },

  Locations: {
    heading: { "en-ae": "Visit us", "ar-ae": "زُرنا" },
  },

  MapEmbed: {
    location: "dubai-office",
  },
});
