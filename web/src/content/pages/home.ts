// Data only: the reset command in studio builds the Home document from this file.
// A translated field takes { "en-ae": …, "ar-ae": … }; a plain value is the same in every locale.
import { definePage } from "../definePage";

export const home = definePage({
  PageHead: {
    title: { "en-ae": "Hello Streak — Minimal Starter", "ar-ae": "Hello Streak — قالب بداية بسيط" },
    description: {
      "en-ae": "A minimal Hello World app built with Streak.js — the static site generator for React.",
      "ar-ae": "تطبيق Hello World بسيط مبني باستخدام Streak.js — مولّد المواقع الثابتة لـ React.",
    },
  },

  HelloBanner: {
    heading: { "en-ae": "Hello, World.", "ar-ae": "مرحباً بالعالم." },
    subheading: {
      "en-ae": "Build blazing-fast static sites with React components, zero runtime overhead.",
      "ar-ae": "ابنِ مواقع ثابتة فائقة السرعة بمكوّنات React، دون أي عبء وقت التشغيل.",
    },
    cta: { label: { "en-ae": "Get Started", "ar-ae": "ابدأ الآن" }, href: "#features" },
    // A different image per locale, such as a banner with text in it.
    backgroundImage: {
      "en-ae": { src: "https://picsum.photos/seed/streakjs-hero/1600/900" },
      "ar-ae": { src: "https://picsum.photos/seed/streakjs-hero-ar/1600/900" },
    },
  },

  HelloFeatures: {
    heading: { "en-ae": "What Streak.js gives you", "ar-ae": "ما يقدّمه لك Streak.js" },
    features: [
      {
        id: "f1",
        title: { "en-ae": "Static HTML at Build Time", "ar-ae": "HTML ثابت وقت البناء" },
        description: {
          "en-ae":
            "Every page is pre-rendered to plain HTML. No framework ships to the browser — just fast, indexable markup.",
          "ar-ae":
            "تُعرض كل صفحة مسبقاً كـ HTML عادي. لا يُرسل أي إطار عمل إلى المتصفح — فقط شيفرة سريعة قابلة للفهرسة.",
        },
        // The same image in every locale, with its alt text in each.
        image: {
          "en-ae": { src: "https://picsum.photos/seed/streak-feat-1/600/400", alt: "Server rack with code" },
          "ar-ae": { src: "https://picsum.photos/seed/streak-feat-1/600/400", alt: "خزانة خوادم مع شيفرة برمجية" },
        },
      },
      {
        id: "f2",
        title: { "en-ae": "Widget-Driven Pages", "ar-ae": "صفحات مبنية من الودجات" },
        description: {
          "en-ae":
            "Pages are assembled from independent widgets. Each widget owns its markup, styles, and optional client script.",
          "ar-ae":
            "تُجمَّع الصفحات من ودجات مستقلة. لكل ودجة شيفرتها وأنماطها وسكربت اختياري يعمل في المتصفح.",
        },
        image: {
          "en-ae": { src: "https://picsum.photos/seed/streak-feat-2/600/400", alt: "Modular component blocks" },
          "ar-ae": { src: "https://picsum.photos/seed/streak-feat-2/600/400", alt: "مكعبات مكوّنات قابلة للتركيب" },
        },
      },
      {
        id: "f3",
        title: { "en-ae": "Dynamic on Demand", "ar-ae": "محتوى ديناميكي عند الطلب" },
        description: {
          "en-ae":
            "Heavy content is deferred with <Dynamic>. Load it on scroll, on click, or after a delay — your call.",
          "ar-ae":
            "يُؤجَّل المحتوى الثقيل باستخدام <Dynamic>. حمّله عند التمرير أو النقر أو بعد مهلة — القرار لك.",
        },
        image: {
          "en-ae": { src: "https://picsum.photos/seed/streak-feat-3/600/400", alt: "Loading spinner to finished state" },
          "ar-ae": { src: "https://picsum.photos/seed/streak-feat-3/600/400", alt: "مؤشر تحميل يتحول إلى حالة مكتملة" },
        },
      },
    ],
  },

  // Commands and output: the same in every locale.
  HelloTerminal: {
    lines: [
      "$ cat streak.sitemap.json",
      "→ 4 pages · 8 widgets on this one",
      "$ streak-forge build",
      "✓ ListPageHandler   → data",
      "✓ ListPageLayout    → shell",
      "✓ 8 widgets         → HTML strings",
      "✓ out/1.0.0/raw-content.json ready",
      "$ _",
    ],
  },

  HelloAnimated: {
    words: { "en-ae": ["Fast", "Beautiful", "Powerful", "Reliable"], "ar-ae": ["سريع", "جميل", "قوي", "موثوق"] },
    cards: [
      {
        id: "c1",
        icon: "⚡",
        title: { "en-ae": "Zero Runtime", "ar-ae": "بلا وقت تشغيل" },
        description: {
          "en-ae": "Pages are pre-rendered at build time. No framework ships to the browser — just lean, fast HTML.",
          "ar-ae": "تُعرض الصفحات مسبقاً وقت البناء. لا يُرسل أي إطار عمل إلى المتصفح — فقط HTML خفيف وسريع.",
        },
      },
      {
        id: "c2",
        icon: "🧩",
        title: { "en-ae": "Widget System", "ar-ae": "نظام الودجات" },
        description: {
          "en-ae": "Assemble pages from independent React widgets. Each widget owns its markup, styles, and Scripts.",
          "ar-ae": "اجمع صفحاتك من ودجات React مستقلة. لكل ودجة شيفرتها وأنماطها وسكربتاتها.",
        },
      },
      {
        id: "c3",
        icon: "✨",
        title: { "en-ae": "Script & Dynamic", "ar-ae": "Script و Dynamic" },
        description: {
          "en-ae": "Drop in client interactivity with Script. Defer heavy content with Dynamic — loaded on demand.",
          "ar-ae": "أضف التفاعل في المتصفح باستخدام Script، وأجّل المحتوى الثقيل باستخدام Dynamic — يُحمَّل عند الطلب.",
        },
      },
    ],
  },

  HelloMessage: {
    quote: {
      "en-ae": "Streak.js is the missing link between a React component tree and a genuinely static website.",
      "ar-ae": "Streak.js هو الحلقة المفقودة بين شجرة مكوّنات React وموقع ثابت حقاً.",
    },
    bonusFact: {
      "en-ae":
        "At build time Streak serialises your data handler output, renders every React widget to an HTML string, and stitches it all into a complete page — no hydration, no client bundle.",
      "ar-ae":
        "وقت البناء، يحوّل Streak مخرجات معالج البيانات إلى نص، ويعرض كل ودجة React كنص HTML، ثم يجمع كل ذلك في صفحة كاملة — بلا hydration وبلا حزمة للمتصفح.",
    },
  },

  HelloDynamicScript: {
    label: {
      "en-ae": "Loaded from a Dynamic component — server value passed via Script options.",
      "ar-ae": "حُمّل من مكوّن Dynamic — قيمة من الخادم مُرّرت عبر خيارات Script.",
    },
    count: 1,
  },
});
