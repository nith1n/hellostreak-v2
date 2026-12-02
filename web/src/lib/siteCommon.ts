// Data every page shares: branding and nav, from CommonHandler with fallbacks.
export interface CommonData {
  branding?: { logoSrc?: string; logoAlt?: string; tagline?: string };
  nav?: { links?: { label: string; href: string }[] };
}

export const siteCommon = (common?: CommonData) => ({
  branding: {
    logoSrc: common?.branding?.logoSrc ?? "/images/streak-logo.svg",
    logoAlt: common?.branding?.logoAlt ?? "Streak.js",
    tagline: common?.branding?.tagline ?? "The React static site generator.",
  },
  nav: {
    links: common?.nav?.links ?? [
      { label: "Home", href: "/" },
      { label: "Docs", href: "/docs" },
      { label: "About", href: "/about" },
      { label: "GitHub", href: "#" },
    ],
  },
  year: new Date().getFullYear(),
});
