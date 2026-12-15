import { Preload, Script, type GDom } from "streak-forge/components";
import type { WidgetData } from "../content/defineWidget";
import type { SiteCommon } from "../lib/siteCommon";
import type definition from "../content/widgets/helloBanner";

type HelloBannerProps = { data?: WidgetData<typeof definition>; common?: Partial<SiteCommon> };

const HelloBanner = (props: HelloBannerProps) => {
  // No data: removed from the page since the sitemap was made.
  if (!props?.data) return null;
  const badge = props?.data?.badge;
  const heading = props?.data?.heading ?? "Hello, World.";
  const subheading = props?.data?.subheading;
  const cta = props?.data?.cta;
  const backgroundImage = props?.data?.backgroundImage;
  const accentColor = props?.data?.accentColor ?? "#818cf8";
  const animationMs = props?.data?.animationMs ?? 700;
  const idSuffix = props?.data?.idSuffix ?? "";
  // The first use of the widget on the page; later ones have an idSuffix.
  const isFirst = idSuffix === "";
  const scrollHint = props?.common?.strings?.scrollHint;

  return (
    <section
      id={`hello_banner${idSuffix}`}
      className="relative min-h-screen flex flex-col items-center justify-center text-center px-6 overflow-hidden"
      style={{ background: "#0f172a" }}
    >
      {/*
        Background image. The first banner on a page is usually at the top: Preload has the browser
        fetch its image early. A later one loads when it comes near the screen. One src, no
        srcset, so the preload and the img ask for the same file.
      */}
      {backgroundImage && (
        <>
          {isFirst && <Preload href={backgroundImage.src} as="image" media="" />}
          <img
            src={backgroundImage.src}
            alt={backgroundImage.alt ?? ""}
            aria-hidden={backgroundImage.alt ? undefined : "true"}
            className="absolute inset-0 w-full h-full object-cover opacity-20"
            loading={isFirst ? "eager" : "lazy"}
          />
        </>
      )}

      {/* Gradient overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% 40%, rgba(99,102,241,0.18) 0%, transparent 70%)",
        }}
      />

      {/*
        Cursor-follow glow — position driven by --mx/--my CSS vars, set on
        mousemove in the Script below (radial gradient anchored to a CSS var
        position).
      */}
      <div
        id={`hero-cursor-glow${idSuffix}`}
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(600px circle at var(--mx, 50%) var(--my, 40%), rgba(129,140,248,0.14) 0%, transparent 60%)",
        }}
      />
      {/* Content */}
      {/* Content: fades in over the background, which shows from the first frame. */}
      <div
        id={`hero-content${idSuffix}`}
        className="banner-fade relative z-10 max-w-3xl mx-auto"
        style={{ "--banner-fade-ms": `${animationMs}ms` }}
      >
        {badge && (
          <span
            className="inline-block mb-6 px-4 py-1.5 rounded-full text-xs font-semibold ltr:tracking-widest uppercase border"
            style={{
              color: accentColor,
              borderColor: `${accentColor}55`,
              background: `${accentColor}15`,
            }}
          >
            {badge}
          </span>
        )}

        <h1
          id={`hero-heading${idSuffix}`}
          className="text-5xl md:text-7xl font-extrabold text-white leading-tight tracking-tight mb-6"
        >
          {heading}
        </h1>

        {subheading && (
          <p className="text-lg md:text-xl text-gray-400 max-w-xl mx-auto mb-10 leading-relaxed">
            {subheading}
          </p>
        )}

        {cta && (
          <a
            href={cta.href}
            id={`hero-cta${idSuffix}`}
            className="inline-flex items-center gap-2 px-8 py-4 rounded-xl text-slate-900 font-semibold text-base transition-all"
            style={{ background: accentColor }}
          >
            {cta.label}
            <span aria-hidden="true">→</span>
          </a>
        )}
      </div>

      {/* Scroll indicator */}
      <div
        id={`scroll-hint${idSuffix}`}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-gray-500 text-xs"
      >
        {scrollHint && <span>{scrollHint}</span>}
        <div className="w-px h-8 bg-linear-to-b from-gray-500 to-transparent" />
      </div>

      {/*
        Script: CTA hover glow, cursor glow and confetti. accentColor is passed via options - the
        only way to bring server-side values into a browser-side Script function.
      */}
      <Script id={`hello-banner-script${idSuffix}`} options={{ accentColor, idSuffix }}>
        {(gDom: GDom, options: { accentColor: string; idSuffix: string }) => {
          const section = document.getElementById(`hello_banner${options.idSuffix}`);
          const cta = document.getElementById(`hero-cta${options.idSuffix}`);
          const hint = document.getElementById(`scroll-hint${options.idSuffix}`);

          // Glow effect on CTA hover
          if (cta) {
            cta.addEventListener("mouseenter", () => {
              cta.style.boxShadow = `0 0 32px ${options.accentColor}88`;
              cta.style.transform = "translateY(-2px)";
            });
            cta.addEventListener("mouseleave", () => {
              cta.style.boxShadow = "none";
              cta.style.transform = "translateY(0)";
            });
          }

          // Cursor-follow glow — updates --mx/--my consumed by #hero-cursor-glow
          const glow = document.getElementById(`hero-cursor-glow${options.idSuffix}`);
          if (section && glow) {
            section.addEventListener(
              "mousemove",
              (e: MouseEvent) => {
                const r = section.getBoundingClientRect();
                const mx = ((e.clientX - r.left) / r.width) * 100;
                const my = ((e.clientY - r.top) / r.height) * 100;
                glow.style.setProperty("--mx", `${mx}%`);
                glow.style.setProperty("--my", `${my}%`);
              },
              { passive: true }
            );
          }

          // Confetti burst on CTA click — native Web Animations API, no
          // extra dependency.
          if (cta) {
            cta.addEventListener("click", () => {
              const colors = [options.accentColor, "#ec4899", "#a78bfa", "#34d399", "#facc15"];
              const rect = cta.getBoundingClientRect();
              const originX = rect.left + rect.width / 2;
              const originY = rect.top + rect.height / 2;

              for (let i = 0; i < 16; i++) {
                const piece = document.createElement("span");
                piece.style.position = "fixed";
                piece.style.left = `${originX}px`;
                piece.style.top = `${originY}px`;
                piece.style.width = "8px";
                piece.style.height = "8px";
                piece.style.borderRadius = i % 2 === 0 ? "9999px" : "2px";
                piece.style.background = colors[i % colors.length] ?? "#818cf8";
                piece.style.pointerEvents = "none";
                piece.style.zIndex = "9999";
                document.body.appendChild(piece);

                const angle = (Math.PI * 2 * i) / 16 + Math.random() * 0.4;
                const distance = 90 + Math.random() * 90;
                const dx = Math.cos(angle) * distance;
                const dy = Math.sin(angle) * distance - 40; // slight upward bias

                const anim = piece.animate(
                  [
                    { transform: "translate(0, 0) rotate(0deg)", opacity: 1 },
                    {
                      transform: `translate(${dx}px, ${dy}px) rotate(${Math.random() * 360}deg)`,
                      opacity: 0,
                    },
                  ],
                  { duration: 700 + Math.random() * 300, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }
                );
                anim.onfinish = () => piece.remove();
              }
            });
          }

          // Hide scroll hint when user scrolls down
          if (hint) {
            window.addEventListener(
              "scroll",
              () => {
                hint.style.opacity = window.scrollY > 50 ? "0" : "1";
              },
              { passive: true }
            );
          }
        }}
      </Script>
    </section>
  );
};

export default HelloBanner;
