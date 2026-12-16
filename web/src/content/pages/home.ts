// Data only: the reset command in studio builds the Home document from this file.
// A translated field takes { "en-ae": …, "ar-ae": … }; a plain value is the same in every locale.
import { definePage, use } from "../definePage";

export const home = definePage({
  PageHead: {
    title: { "en-ae": "Hello Streak — Minimal Starter", "ar-ae": "Hello Streak — قالب بداية بسيط" },
    description: {
      "en-ae": "A minimal Hello World app built with Streak.js — the static site generator for React.",
      "ar-ae": "تطبيق Hello World بسيط مبني باستخدام Streak.js — مولّد المواقع الثابتة لـ React.",
    },
  },

  HelloBanner: {
    badge: { "en-ae": "Streak.js Hello World", "ar-ae": "Streak.js مرحباً بالعالم" },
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
    moreLabel: { "en-ae": "How does the build work?", "ar-ae": "كيف يعمل البناء؟" },
    moreHeading: { "en-ae": "How the build pipeline works", "ar-ae": "كيف تعمل مراحل البناء" },
    moreSteps: {
      "en-ae": [
        "streak-forge pre-build reads streak.sitemap.json",
        "It calls each page's data handler and gets back a data object",
        "Each widget receives its slice as props.data",
        "React renders the widgets to HTML strings",
        "Each page's output lands in out/ — done.",
      ],
      "ar-ae": [
        "يقرأ streak-forge pre-build الملف streak.sitemap.json",
        "يستدعي معالج البيانات لكل صفحة ويحصل على كائن البيانات",
        "تتلقى كل ودجة جزءها من البيانات في props.data",
        "يحوّل React الودجات إلى نصوص HTML",
        "تُكتب كل صفحة في out/ — وانتهى.",
      ],
    },
  },

  // An example video (Blender's open film, CC BY): replace it with the project's own.
  VideoEmbed: {
    heading: { "en-ae": "See it in action", "ar-ae": "شاهده أثناء العمل" },
    url: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
    title: { "en-ae": "Big Buck Bunny, a short film by the Blender Foundation", "ar-ae": "Big Buck Bunny، فيلم قصير من مؤسسة Blender" },
    poster: { src: "https://picsum.photos/seed/streakjs-video/1280/720" },
    caption: {
      "en-ae": "The video loads from YouTube only when you press play.",
      "ar-ae": "لا يُحمَّل الفيديو من يوتيوب إلا عند الضغط على زر التشغيل.",
    },
  },

  // A second banner: the same widget again, with its own content (see use() in definePage.ts).
  SecondBanner: use("HelloBanner", {
    heading: { "en-ae": "Edit it in the CMS.", "ar-ae": "عدّله في نظام إدارة المحتوى." },
    subheading: {
      "en-ae": "Every text, image and link on this page is a field in Sanity. Code gives the structure; editors change the content.",
      "ar-ae": "كل نص وصورة ورابط في هذه الصفحة حقل في Sanity. الشيفرة تحدد البنية، والمحررون يغيّرون المحتوى.",
    },
    cta: { label: { "en-ae": "Contact us", "ar-ae": "تواصل معنا" }, href: "/contact" },
    backgroundImage: { src: "https://picsum.photos/seed/streakjs-cms/1600/900" },
    accentColor: "#34d399",
  }),

  HelloDynamicScript: {
    label: {
      "en-ae": "Loaded from a Dynamic component — server value passed via Script options.",
      "ar-ae": "حُمّل من مكوّن Dynamic — قيمة من الخادم مُرّرت عبر خيارات Script.",
    },
    count: 1,
  },
});
