// Data only: the reset command in studio builds the Docs document from this file.
import { definePage } from "../definePage";
import { home } from "./home";

export const docs = definePage({
  PageHead: {
    title: { "en-ae": "Hello Streak — Docs", "ar-ae": "Hello Streak — التوثيق" },
    description: {
      "en-ae": "Preload, Script, Dynamic, loadPackage — every Streak.js primitive this app uses, explained.",
      "ar-ae": "Preload و Script و Dynamic و loadPackage — شرح لكل أداة من أدوات Streak.js يستخدمها هذا التطبيق.",
    },
  },

  HelloBanner: {
    heading: { "en-ae": "Read the docs.", "ar-ae": "اقرأ التوثيق." },
    subheading: {
      "en-ae": "Every widget on this site demonstrates a real Streak.js primitive — this page is the index.",
      "ar-ae": "كل ودجة في هذا الموقع تعرض أداة حقيقية من Streak.js — وهذه الصفحة هي الفهرس.",
    },
    cta: { label: { "en-ae": "Jump to concepts", "ar-ae": "انتقل إلى المفاهيم" }, href: "#features" },
    backgroundImage: { src: "https://picsum.photos/seed/streakjs-hero-docs/1600/900" },
    accentColor: "#34d399",
  },

  // The same as on Home.
  HelloFeatures: home.HelloFeatures.data,
  HelloTerminal: home.HelloTerminal.data,
  HelloAnimated: home.HelloAnimated.data,

  HelloMessage: {
    quote: {
      "en-ae": "The best documentation is a real app you can read from top to bottom.",
      "ar-ae": "أفضل توثيق هو تطبيق حقيقي يمكنك قراءته من أوله إلى آخره.",
    },
    bonusFact: {
      "en-ae":
        "Script's child function is serialised via .toString() and run as an IIFE - it can't close over widget-scope variables, so the options prop is the only bridge from server data into browser code.",
      "ar-ae":
        "تُحوَّل دالة Script إلى نص عبر ‎.toString()‎ وتُنفَّذ مباشرة — لا يمكنها الوصول إلى متغيرات الودجة، لذا فإن خاصية options هي الجسر الوحيد لنقل بيانات الخادم إلى شيفرة المتصفح.",
    },
  },

  HelloDynamicScript: home.HelloDynamicScript.data,
});
