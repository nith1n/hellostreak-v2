// ─── Data Handler ─────────────────────────────────────────────────────────────
// Default-exported async function. Each key must match a widget "type" in the
// sitemap. Streak passes { data: value } to the matching widget as props.
// ─────────────────────────────────────────────────────────────────────────────

import { pageData } from "../content/definePage";
import { home as homePage } from "../content/home";
import { siteCommon, type CommonData } from "../lib/siteCommon";

const stall = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// What "/docs" and "/about" replace in the home page's content (src/content/home.ts),
// keyed by streak.sitemap.json's metadata.pageName. The rest of the content
// (HelloFeatures, HelloAnimated, HelloTerminal...) is shared by all pages.
const PAGE_CONTENT = {
  docs: {
    pageTitle: "Hello Streak — Docs",
    pageDescription: "Preload, Script, Dynamic, loadPackage — every Streak.js primitive this app uses, explained.",
    heading: "Read the docs.",
    subheading: "Every widget on this site demonstrates a real Streak.js primitive — this page is the index.",
    cta: { label: "Jump to concepts", href: "#features" },
    backgroundSeed: "streakjs-hero-docs",
    accentColor: "#34d399",
    quote: "The best documentation is a real app you can read from top to bottom.",
    bonusFact:
      "Script's child function is serialised via .toString() and run as an IIFE - it can't close over widget-scope variables, so the options prop is the only bridge from server data into browser code.",
  },
  about: {
    pageTitle: "Hello Streak — About",
    pageDescription: "Why we built a zero-runtime static site generator.",
    heading: "About Streak.js.",
    subheading: "The missing link between a React component tree and a genuinely static website.",
    cta: { label: "See how it's built", href: "#features" },
    backgroundSeed: "streakjs-hero-about",
    accentColor: "#f472b6",
    quote: "We wanted React's ergonomics without shipping React to the browser.",
    bonusFact:
      "Every page in this app - home, docs, and this one - is pre-rendered once at build time. Nothing here re-renders in the browser.",
  },
} as const;

type PageName = keyof typeof PAGE_CONTENT;

const isPageName = (value: unknown): value is PageName =>
  typeof value === "string" && value in PAGE_CONTENT;

const getHomeData = async (metadata?: Record<string, unknown>, { common }: { common?: CommonData } = {}) => {
  await stall(500); // Simulate delay

  console.info("[HomeDataHandler] received metadata:", metadata);

  // undefined for the home page.
  const page = isPageName(metadata?.pageName) ? PAGE_CONTENT[metadata.pageName] : undefined;

  // "/" has its own handler (HomePageHandler). These pages start from the home page's content in code.
  const home = pageData(homePage);

  return {
    status: 200,

    // common key — Streak passes this as props.common to every widget on the page.
    common: siteCommon(common),

    HelloNav: {
      // Only widget-specific data stays here; branding/nav come via props.common.
      streakCount: 128,
    },

    HelloFooter: {
      // No widget-specific data — HelloFooter reads everything from props.common.
    },

    ...home,
    ...(page && {
      PageHead: {
        title: page.pageTitle,
        description: page.pageDescription,
      },

      HelloBanner: {
        ...home.HelloBanner,
        heading: page.heading,
        subheading: page.subheading,
        cta: page.cta,
        // Seeded URL so the image stays consistent across builds, distinct per page.
        backgroundImage: `https://picsum.photos/seed/${page.backgroundSeed}/1600/900`,
        accentColor: page.accentColor,
      },

      HelloMessage: {
        ...home.HelloMessage,
        quote: page.quote,
        bonusFact: page.bonusFact,
      },
    }),
  };
};

export default getHomeData;
