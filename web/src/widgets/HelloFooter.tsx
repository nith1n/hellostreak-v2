import { DEFAULT_LOCALE } from "../content/locales";
import { formatNumber } from "../lib/format";
import type { SiteCommon } from "../lib/siteCommon";

type HelloFooterProps = {
  data?: Record<string, never>;
  common?: Partial<SiteCommon>;
};

const HelloFooter = (props: HelloFooterProps) => {
  const footer = props?.common?.footer;
  const locale = props?.common?.locale ?? DEFAULT_LOCALE;
  const year = formatNumber(locale, props?.common?.year ?? new Date().getFullYear(), { useGrouping: false });
  const copyright = footer?.copyright?.replaceAll("{year}", year);
  const builtWithText = props?.common?.strings?.builtWith;
  const builtWith = footer?.builtWith;

  return (
    <footer
      className="py-12 px-6 border-t"
      style={{
        background: "#0f172a",
        borderColor: "rgba(255,255,255,0.07)",
      }}
    >
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          {footer?.logo && (
            <img
              src={footer.logo.src}
              alt={footer.logo.alt ?? ""}
              width={28}
              height={28}
              className="w-7 h-7 opacity-80"
            />
          )}
          <span className="text-white font-semibold">
            Streak<span className="text-indigo-400">.js</span>
          </span>
          {footer?.tagline && (
            <>
              <span className="text-gray-600 text-sm hidden md:inline">-</span>
              <span className="text-gray-500 text-sm hidden md:inline">{footer.tagline}</span>
            </>
          )}
        </div>

        {/* Copyright */}
        {(copyright || builtWith) && (
          <p className="text-gray-600 text-sm">
            {copyright}
            {copyright && builtWith && " "}
            {builtWith && (
              <>
                {builtWithText && `${builtWithText} `}
                <span className="text-indigo-400">{builtWith}</span>.
              </>
            )}
          </p>
        )}
      </div>
    </footer>
  );
};

export default HelloFooter;
