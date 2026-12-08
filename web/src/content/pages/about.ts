// Data only: the reset command in studio builds the About document from this file.
import { definePage } from "../definePage";
import { home } from "./home";

export const about = definePage({
  PageHead: {
    title: "Hello Streak — About",
    description: "Why we built a zero-runtime static site generator.",
  },

  HelloBanner: {
    heading: "About Streak.js.",
    subheading: "The missing link between a React component tree and a genuinely static website.",
    cta: { label: "See how it's built", href: "#features" },
    backgroundImage: { src: "https://picsum.photos/seed/streakjs-hero-about/1600/900" },
    accentColor: "#f472b6",
  },

  // The same as on Home.
  HelloFeatures: home.HelloFeatures.data,
  HelloTerminal: home.HelloTerminal.data,
  HelloAnimated: home.HelloAnimated.data,

  HelloMessage: {
    quote: "We wanted React's ergonomics without shipping React to the browser.",
    bonusFact:
      "Every page in this app - home, docs, and this one - is pre-rendered once at build time. Nothing here re-renders in the browser.",
  },

  HelloDynamicScript: home.HelloDynamicScript.data,
});
