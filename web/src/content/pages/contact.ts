// Data only: the reset command in studio builds the Contact document from this file.
import { definePage } from "../definePage";

export const contact = definePage({
  PageHead: {
    title: "Hello Streak — Contact",
    description: "Questions, ideas or a bug to report? Here is how to reach the Streak.js team.",
  },

  HelloBanner: {
    heading: "Get in touch.",
    subheading: "Questions, ideas or a bug to report — we read every message.",
    cta: { label: "Ways to reach us", href: "#features" },
    backgroundImage: "https://picsum.photos/seed/streakjs-contact/1600/900",
  },

  HelloFeatures: {
    heading: "Ways to reach us",
    features: [
      {
        id: "email",
        title: "Email",
        description: "Write to hello@example.com and we will answer within two working days.",
        image: "https://picsum.photos/seed/streak-contact-1/600/400",
        imageAlt: "An envelope on a desk",
      },
      {
        id: "github",
        title: "GitHub",
        description: "Report bugs and suggest features in the issue tracker.",
        image: "https://picsum.photos/seed/streak-contact-2/600/400",
        imageAlt: "A laptop showing code",
      },
      {
        id: "community",
        title: "Community",
        description: "Ask other Streak.js developers in the discussion forum.",
        image: "https://picsum.photos/seed/streak-contact-3/600/400",
        imageAlt: "People talking around a table",
      },
    ],
  },

  HelloMessage: {
    quote: "The fastest way to a better Streak.js is a message from someone using it.",
  },
});
