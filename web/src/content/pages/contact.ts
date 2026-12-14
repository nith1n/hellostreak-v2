// Data only: the reset command in studio builds the Contact document from this file.
import { definePage } from "../definePage";

export const contact = definePage({
  PageHead: {
    title: { "en-ae": "Hello Streak — Contact", "ar-ae": "Hello Streak — تواصل معنا" },
    description: {
      "en-ae": "Questions, ideas or a bug to report? Here is how to reach the Streak.js team.",
      "ar-ae": "لديك سؤال أو فكرة أو خطأ تريد الإبلاغ عنه؟ إليك طرق التواصل مع فريق Streak.js.",
    },
  },

  HelloBanner: {
    heading: { "en-ae": "Get in touch.", "ar-ae": "تواصل معنا." },
    subheading: {
      "en-ae": "Questions, ideas or a bug to report — we read every message.",
      "ar-ae": "أسئلة أو أفكار أو خطأ تريد الإبلاغ عنه — نقرأ كل رسالة.",
    },
    cta: { label: { "en-ae": "Ways to reach us", "ar-ae": "طرق التواصل" }, href: "#features" },
    backgroundImage: { src: "https://picsum.photos/seed/streakjs-contact/1600/900" },
  },

  HelloFeatures: {
    heading: { "en-ae": "Ways to reach us", "ar-ae": "طرق التواصل" },
    features: [
      {
        id: "email",
        title: { "en-ae": "Email", "ar-ae": "البريد الإلكتروني" },
        description: {
          "en-ae": "Write to hello@example.com and we will answer within two working days.",
          "ar-ae": "راسلنا على hello@example.com وسنرد خلال يومي عمل.",
        },
        image: {
          "en-ae": { src: "https://picsum.photos/seed/streak-contact-1/600/400", alt: "An envelope on a desk" },
          "ar-ae": { src: "https://picsum.photos/seed/streak-contact-1/600/400", alt: "ظرف رسالة على مكتب" },
        },
      },
      {
        id: "github",
        title: "GitHub",
        description: {
          "en-ae": "Report bugs and suggest features in the issue tracker.",
          "ar-ae": "أبلغ عن الأخطاء واقترح الميزات في متتبع المشكلات.",
        },
        image: {
          "en-ae": { src: "https://picsum.photos/seed/streak-contact-2/600/400", alt: "A laptop showing code" },
          "ar-ae": { src: "https://picsum.photos/seed/streak-contact-2/600/400", alt: "حاسوب محمول يعرض شيفرة برمجية" },
        },
      },
      {
        id: "community",
        title: { "en-ae": "Community", "ar-ae": "المجتمع" },
        description: {
          "en-ae": "Ask other Streak.js developers in the discussion forum.",
          "ar-ae": "اسأل مطوّري Streak.js الآخرين في منتدى النقاش.",
        },
        image: {
          "en-ae": { src: "https://picsum.photos/seed/streak-contact-3/600/400", alt: "People talking around a table" },
          "ar-ae": { src: "https://picsum.photos/seed/streak-contact-3/600/400", alt: "أشخاص يتحدثون حول طاولة" },
        },
      },
    ],
  },

  HelloMessage: {
    quote: {
      "en-ae": "The fastest way to a better Streak.js is a message from someone using it.",
      "ar-ae": "أسرع طريق إلى Streak.js أفضل هو رسالة من شخص يستخدمه.",
    },
  },
});
