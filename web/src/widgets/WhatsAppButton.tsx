import { Script, type GDom } from "streak-forge/components";
import { WhatsAppIcon } from "../common/icons";
import { whatsappHref } from "../integrations/maps";
import { whatsappButtonNumber } from "../lib/site";
import type { SiteCommon } from "../lib/siteCommon";

type WhatsAppButtonProps = { data?: Record<string, never>; common?: Partial<SiteCommon> };

// A round WhatsApp button in the bottom corner of every page (right on left-to-right pages, left on
// right-to-left ones), placed by the layout like the cookie banner and set up in Site settings:
// shown when the WhatsApp button is on and there is a number (whatsappButtonNumber).
// WhatsApp's darker green: white on its bright green is under 2:1 contrast.
// It is a plain link to wa.me: nothing loads from WhatsApp until the visitor taps it, so it doesn't
// wait for cookie consent. Its Script only lifts it above the cookie banner while that is open.
const WhatsAppButton = (props: WhatsAppButtonProps) => {
  const site = props?.common?.site;
  const number = whatsappButtonNumber(site);
  if (!number) return null;
  const strings = props?.common?.strings;
  const label = [strings?.whatsappChat, strings?.newTab].filter(Boolean).join(" ");

  return (
    <>
      <a
        id="whatsapp-button"
        href={whatsappHref(number, site?.whatsappMessage)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label || undefined}
        className="fixed bottom-4 end-4 md:bottom-6 md:end-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#128C7E] text-white shadow-lg ring-1 ring-black/5 hover:bg-[#075E54] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 motion-safe:transition-[bottom,background-color] motion-safe:duration-200"
      >
        <WhatsAppIcon className="w-7 h-7" />
      </a>
      <Script id="whatsapp-button-script" options={{ gap: 8 }}>
        {(gDom: GDom, options: { gap: number }) => {
          const button = document.getElementById("whatsapp-button");
          const banner = document.getElementById("cookie-consent");
          if (!button || !banner) return;
          // While the banner is open the button sits above it, so it covers none of its buttons.
          const place = () => {
            button.style.bottom = banner.hidden ? "" : `${gDom.innerHeight - banner.getBoundingClientRect().top + options.gap}px`;
          };
          place();
          new MutationObserver(place).observe(banner, { attributes: true, attributeFilter: ["hidden"] });
          new ResizeObserver(place).observe(banner);
          gDom.addEventListener("resize", place);
        }}
      </Script>
    </>
  );
};

export default WhatsAppButton;
