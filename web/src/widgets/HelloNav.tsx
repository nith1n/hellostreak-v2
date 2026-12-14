import { Dynamic, Script, type GDom } from "streak-forge/components";
import { DEFAULT_LOCALE, htmlLang, localePath } from "../content/locales";
import { fill } from "../content/strings";
import { formatNumber } from "../lib/format";
import type { Alternate, SiteCommon } from "../lib/siteCommon";

type HelloNavProps = {
  data?: {
    streakCount?: number;
  };
  common?: Partial<SiteCommon>;
};

/**
 * The page in its other locales, each named in its own language, as a pill set apart from the nav
 * links: a globe, then one segment per locale, the current one filled and not a link.
 * Nothing when the page is in one locale only.
 */
const LocaleSwitcher = ({ alternates, name }: { alternates: Alternate[]; name?: string }) =>
  alternates.length < 2 ? null : (
    <div
      role="group"
      aria-label={name || undefined}
      className="inline-flex items-center gap-0.5 rounded-full border border-white/15 bg-white/5 p-1 text-xs font-medium"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        className="w-4 h-4 text-gray-400 ms-1.5 me-1 shrink-0"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.7 3.75 5.7 3.75 9S14.5 18.3 12 21M12 3C9.5 5.7 8.25 8.7 8.25 12S9.5 18.3 12 21" />
      </svg>
      {alternates.map(({ locale, label, href, current }) =>
        current ? (
          <span key={locale} aria-current="true" lang={htmlLang(locale)} className="rounded-full bg-white/15 px-3 py-1 text-white">
            {label}
          </span>
        ) : (
          <a
            key={locale}
            href={href}
            lang={htmlLang(locale)}
            hrefLang={htmlLang(locale)}
            className="rounded-full px-3 py-1 text-gray-400 hover:bg-white/10 hover:text-white transition-colors"
          >
            {label}
          </a>
        ),
      )}
    </div>
  );

const HelloNav = (props: HelloNavProps) => {
  const header = props?.common?.header;
  const links = header?.links ?? [];
  const cta = header?.cta;
  const streakCount = props?.data?.streakCount ?? 0;
  const alternates = props?.common?.alternates ?? [];
  const locale = props?.common?.locale ?? DEFAULT_LOCALE;
  const strings = props?.common?.strings;
  const lang = htmlLang(locale);

  return (
    <header
      id="site-nav"
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
    >
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <a href={localePath(locale, "/")} className="flex items-center gap-3 group">
          {header?.logo && (
            <img
              src={header.logo.src}
              alt={header.logo.alt ?? ""}
              width={32}
              height={32}
              className="w-8 h-8"
            />
          )}
          <span className="text-white font-semibold text-lg tracking-tight group-hover:opacity-80 transition-opacity">
            Streak<span className="text-indigo-400">.js</span>
          </span>

          {/* Streak-count badge — counts up from 0 on mount via Script */}
          {streakCount > 0 && (
            <span
              id="streak-badge"
              className="hidden sm:inline-flex items-center gap-1 ml-1 px-2.5 py-1 rounded-full text-xs font-semibold border border-orange-500/30 text-orange-300"
              style={{ background: "rgba(249,115,22,0.1)" }}
              title={strings?.dayStreak ? fill(strings.dayStreak, { count: formatNumber(locale, streakCount) }) : undefined}
            >
              <span aria-hidden="true">🔥</span>
              <span id="streak-count">{formatNumber(locale, 0)}</span>
            </span>
          )}
        </a>

        {/* Desktop links */}
        <nav className="hidden md:flex items-center gap-8">
          {links.map((link) => (
            <a
              key={link.id}
              href={link.href}
              className="text-sm text-gray-300 hover:text-white transition-colors font-medium"
            >
              {link.label}
            </a>
          ))}
          {alternates.length > 1 && <span aria-hidden="true" className="h-5 w-px bg-white/15" />}
          <LocaleSwitcher alternates={alternates} name={strings?.languages} />
          {cta?.label && (
            <a
              href={cta.href}
              className="text-sm bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg transition-colors font-medium"
            >
              {cta.label}
            </a>
          )}
        </nav>

        {/* Mobile hamburger — hidden on md+ */}
        <button
          id="mobile-menu-btn"
          className="md:hidden flex flex-col justify-center gap-1.5 w-10 h-10 text-gray-300 hover:text-white transition-colors"
          aria-label={strings?.menuToggle || undefined}
          aria-expanded="false"
        >
          <span id="ham-top"    className="block w-6 h-0.5 bg-current transition-all duration-300 origin-center"></span>
          <span id="ham-mid"    className="block w-6 h-0.5 bg-current transition-all duration-300"></span>
          <span id="ham-bottom" className="block w-6 h-0.5 bg-current transition-all duration-300 origin-center"></span>
        </button>
      </div>

      {/* Mobile menu — absent from initial HTML, injected on first hamburger click */}
      <Dynamic id="hello-mobile-menu">
        <nav
          id="mobile-menu-content"
          className="md:hidden border-t border-white/10 px-6 py-5 flex flex-col gap-1"
          style={{
            background: "rgba(15,23,42,0.97)",
            backdropFilter: "blur(12px)",
            opacity: 0,
            transition: "opacity 0.2s ease",
          }}
        >
          {links.map((link) => (
            <a
              key={link.id}
              href={link.href}
              className="text-sm text-gray-300 hover:text-white transition-colors font-medium py-3 border-b border-white/5"
            >
              {link.label}
            </a>
          ))}
          {alternates.length > 1 && (
            <div className="flex items-center justify-between gap-4 py-3 border-b border-white/5">
              {strings?.languages && (
                <span aria-hidden="true" className="text-sm text-gray-400">
                  {strings.languages}
                </span>
              )}
              <LocaleSwitcher alternates={alternates} name={strings?.languages} />
            </div>
          )}
          {cta?.label && (
            <a
              href={cta.href}
              className="mt-3 text-sm bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-lg transition-colors font-medium text-center"
            >
              {cta.label}
            </a>
          )}
        </nav>
      </Dynamic>

      <Script id="hello-nav-script" options={{ streakCount, lang }}>
        {(gDom: GDom, options: { streakCount: number; lang: string }) => {
          const nav = document.getElementById("site-nav");
          if (!nav) return;

          // Count up the streak badge from 0 -> options.streakCount.
          const countEl = document.getElementById("streak-count");
          const target = options.streakCount ?? 0;
          if (countEl && target > 0) {
            // The page's locale's digits and grouping, as formatNumber gives them on the server.
            const format = new Intl.NumberFormat(options.lang);
            const durationMs = 900;
            const start = performance.now();
            const tick = (now: number) => {
              const progress = Math.min((now - start) / durationMs, 1);
              const eased = 1 - Math.pow(1 - progress, 3);
              countEl.textContent = format.format(Math.round(eased * target));
              if (progress < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
          }

          const onScroll = () => {
            if (window.scrollY > 60) {
              nav.style.background = "rgba(15, 23, 42, 0.95)";
              nav.style.backdropFilter = "blur(12px)";
              nav.style.borderBottom = "1px solid rgba(255,255,255,0.08)";
            } else {
              nav.style.background = "transparent";
              nav.style.backdropFilter = "none";
              nav.style.borderBottom = "none";
            }
          };
          window.addEventListener("scroll", onScroll, { passive: true });
          onScroll();

          const btn = document.getElementById("mobile-menu-btn");
          const hamTop    = document.getElementById("ham-top");
          const hamMid    = document.getElementById("ham-mid");
          const hamBottom = document.getElementById("ham-bottom");
          if (!btn) return;

          let menuOpen   = false;
          let menuLoaded = false;

          const setHamburger = (open: boolean) => {
            if (!hamTop || !hamMid || !hamBottom) return;
            if (open) {
              hamTop.style.transform    = "translateY(8px) rotate(45deg)";
              hamMid.style.opacity      = "0";
              hamBottom.style.transform = "translateY(-8px) rotate(-45deg)";
            } else {
              hamTop.style.transform    = "";
              hamMid.style.opacity      = "1";
              hamBottom.style.transform = "";
            }
            btn.setAttribute("aria-expanded", open ? "true" : "false");
          };

          btn.addEventListener("click", () => {
            if (!menuLoaded) {
              gDom.loadDynamicComponent("hello-mobile-menu", () => {
                const menu = document.getElementById("mobile-menu-content");
                if (!menu) return;
                requestAnimationFrame(() => { menu.style.opacity = "1"; });
              });
              menuLoaded = true;
              menuOpen   = true;
              setHamburger(true);
              return;
            }

            const menu = document.getElementById("mobile-menu-content");
            if (!menu) return;

            if (menuOpen) {
              menu.style.opacity = "0";
              setTimeout(() => { menu.style.display = "none"; }, 200);
              menuOpen = false;
              setHamburger(false);
            } else {
              menu.style.display = "";
              requestAnimationFrame(() => { menu.style.opacity = "1"; });
              menuOpen = true;
              setHamburger(true);
            }
          });
        }}
      </Script>
    </header>
  );
};

export default HelloNav;
