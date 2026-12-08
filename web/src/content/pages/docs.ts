// Data only: the reset command in studio builds the Docs document from this file.
import { definePage } from "../definePage";
import { home } from "./home";

export const docs = definePage({
  PageHead: {
    title: "Hello Streak — Docs",
    description: "Preload, Script, Dynamic, loadPackage — every Streak.js primitive this app uses, explained.",
  },

  HelloBanner: {
    heading: "Read the docs.",
    subheading: "Every widget on this site demonstrates a real Streak.js primitive — this page is the index.",
    cta: { label: "Jump to concepts", href: "#features" },
    backgroundImage: { src: "https://picsum.photos/seed/streakjs-hero-docs/1600/900" },
    accentColor: "#34d399",
  },

  // The same as on Home.
  HelloFeatures: home.HelloFeatures.data,
  HelloTerminal: home.HelloTerminal.data,
  HelloAnimated: home.HelloAnimated.data,

  HelloMessage: {
    quote: "The best documentation is a real app you can read from top to bottom.",
    bonusFact:
      "Script's child function is serialised via .toString() and run as an IIFE - it can't close over widget-scope variables, so the options prop is the only bridge from server data into browser code.",
  },

  HelloDynamicScript: home.HelloDynamicScript.data,
});
