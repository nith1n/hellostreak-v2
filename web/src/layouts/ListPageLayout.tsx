import { WidgetPlaceholder } from "streak-forge/components";
import type { ListPageMetadata } from "../lib/listPageSitemap";

// Streak renders the layout with the sitemap entry's metadata as props:
// metadata.widgets is the page's widget list, in order (see `bun run sitemap`).
// Every page uses it: the pages in code and the pages made in the CMS.
const ListPageLayout = (props: Partial<ListPageMetadata>) => (
  <html dir="ltr" lang="en">
    <head>
      <WidgetPlaceholder id="PageHead" type="PageHead" />
    </head>
    <body className="bg-white text-gray-900 antialiased">
      {/* Grain overlay. */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 9998,
          pointerEvents: "none",
          opacity: 0.03,
          mixBlendMode: "overlay",
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
      <WidgetPlaceholder id="HelloNav" type="HelloNav" />
      {(props?.widgets ?? []).map(({ id, type }) => (
        <WidgetPlaceholder id={id} type={type} />
      ))}
      <WidgetPlaceholder id="HelloFooter" type="HelloFooter" />
    </body>
  </html>
);

export default ListPageLayout;
