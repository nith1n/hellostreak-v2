// Data only: the reset command in studio builds the About document from this file.
import { definePage } from "../definePage";
import { home } from "./home";

export const about = definePage({
  PageHead: {
    title: { "en-ae": "Hello Streak — About", "ar-ae": "Hello Streak — من نحن" },
    description: {
      "en-ae": "Why we built a zero-runtime static site generator.",
      "ar-ae": "لماذا بنينا مولّد مواقع ثابتة بلا وقت تشغيل.",
    },
  },

  HelloBanner: {
    heading: { "en-ae": "About Streak.js.", "ar-ae": "عن Streak.js." },
    subheading: {
      "en-ae": "The missing link between a React component tree and a genuinely static website.",
      "ar-ae": "الحلقة المفقودة بين شجرة مكوّنات React وموقع ثابت حقاً.",
    },
    cta: { label: { "en-ae": "See how it's built", "ar-ae": "شاهد كيف بُني" }, href: "#features" },
    backgroundImage: { src: "https://picsum.photos/seed/streakjs-hero-about/1600/900" },
    accentColor: "#f472b6",
  },

  // The same as on Home.
  HelloFeatures: home.HelloFeatures.data,
});
