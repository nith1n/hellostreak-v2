import { Dynamic, Script, type GDom } from "streak-forge/components";
import type { WidgetData } from "../content/defineWidget";
import type definition from "../content/widgets/helloFeatures";

type HelloFeaturesProps = { data?: WidgetData<typeof definition> };

const HelloFeatures = (props: HelloFeaturesProps) => {
  // No data: removed from the page since the sitemap was made.
  if (!props?.data) return null;
  const heading = props?.data?.heading ?? "What Streak.js gives you";
  const features = props?.data?.features ?? [];
  const idSuffix = props?.data?.idSuffix ?? "";
  const moreLabel = props?.data?.moreLabel;
  const moreHeading = props?.data?.moreHeading;
  const moreSteps = props?.data?.moreSteps ?? [];
  // The button and its panel only with a label for the button and something to show.
  const hasMore = !!moreLabel && (!!moreHeading || moreSteps.length > 0);

  return (
    <section id={`features${idSuffix}`} className="py-28 px-6 bg-white">
      <div className="max-w-6xl mx-auto">
        {/* Section header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 tracking-tight">
            {heading}
          </h2>
          <div className="mt-4 mx-auto w-16 h-1 rounded-full bg-indigo-500" />
        </div>

        {/* Feature cards - statically rendered */}
        <div className="grid md:grid-cols-3 gap-8">
          {features.map((feature) => (
            <article
              key={feature.id}
              id={`feature-card${idSuffix}-${feature.id}`}
              className="group rounded-2xl overflow-hidden border border-gray-100 shadow-xs hover:shadow-xl transition-all duration-300 bg-white"
            >
              {/* Image */}
              <div className="relative overflow-hidden h-48">
                <img
                  src={feature.image?.src}
                  srcSet={feature.image?.srcset}
                  // Three cards a row from md up, in a 72rem-wide container; one a row below.
                  sizes={feature.image?.srcset ? "(min-width: 768px) 360px, 100vw" : undefined}
                  alt={feature.image?.alt ?? ""}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                  width={feature.image?.width ?? 600}
                  height={feature.image?.height ?? 400}
                />
                <div className="absolute inset-0 bg-linear-to-t from-black/30 to-transparent" />
              </div>

              {/* Text */}
              <div className="p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-gray-500 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </article>
          ))}
        </div>

        {/*
          Dynamic: the panel is NOT in the initial static HTML. It is injected on demand when the
          button is clicked, which keeps the initial HTML smaller.
        */}
        {hasMore && (
          <>
            <Dynamic id={`features-expand-panel${idSuffix}`}>
              <div
                id={`features-panel-content${idSuffix}`}
                className="mt-12 p-8 rounded-2xl bg-indigo-50 border border-indigo-100"
                style={{ opacity: 0, transition: "opacity 0.4s ease" }}
              >
                {moreHeading && <h3 className="text-xl font-bold text-indigo-900 mb-3">{moreHeading}</h3>}
                {moreSteps.length > 0 && (
                  <ol className="list-decimal list-inside space-y-2 text-sm text-indigo-800">
                    {moreSteps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                )}
              </div>
            </Dynamic>

            <div className="mt-10 text-center">
              <button
                id={`expand-features-btn${idSuffix}`}
                className="inline-flex items-center gap-2 px-6 py-3 border border-indigo-300 text-indigo-700 rounded-xl text-sm font-medium hover:bg-indigo-50 transition-colors"
              >
                <span>{moreLabel}</span>
                <span id={`expand-arrow${idSuffix}`} aria-hidden="true">↓</span>
              </button>
            </div>

            <Script id={`hello-features-script${idSuffix}`} options={{ idSuffix }}>
              {(gDom: GDom, options: { idSuffix: string }) => {
                const btn = document.getElementById(`expand-features-btn${options.idSuffix}`);
                const arrow = document.getElementById(`expand-arrow${options.idSuffix}`);
                if (!btn) return;

                let loaded = false;

                btn.addEventListener("click", () => {
                  if (loaded) return;
                  loaded = true;

                  if (arrow) arrow.textContent = "…";
                  btn.setAttribute("disabled", "true");

                  gDom.loadDynamicComponent(`features-expand-panel${options.idSuffix}`, () => {
                    if (arrow) arrow.textContent = "↑";
                    btn.removeAttribute("disabled");

                    const panel = document.getElementById(`features-panel-content${options.idSuffix}`);
                    if (panel) {
                      requestAnimationFrame(() => {
                        panel.style.opacity = "1";
                        panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
                      });
                    }
                  });
                });
              }}
            </Script>
          </>
        )}
      </div>
    </section>
  );
};

export default HelloFeatures;
