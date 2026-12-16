import { Script, type GDom } from "streak-forge/components";
import { PlayIcon } from "../common/icons";
import type { WidgetData } from "../content/defineWidget";
import { DEFAULT_LOCALE, htmlLang } from "../content/locales";
import { fill } from "../content/strings";
import type definition from "../content/widgets/videoEmbed";
import { consentOptions, type ConsentOptions } from "../integrations/consent";
import { parseVideo, PROVIDER_NAMES, videoEmbedUrl, videoWatchUrl } from "../integrations/video";
import type { SiteCommon } from "../lib/siteCommon";

type VideoEmbedProps = { data?: WidgetData<typeof definition>; common?: Partial<SiteCommon> };

/** What the video's Script gets. */
export type VideoEmbedOptions = ConsentOptions & { idSuffix: string; title: string; waits: boolean };

// A YouTube or Vimeo video. The page has only the poster and a play button, a link to the video on
// YouTube or Vimeo that works without JavaScript. The Script turns a click into the player, in the
// providers' privacy modes, so nothing loads from them until the visitor plays it.
// With the cookie banner on (COOKIE_CONSENT), the provider is a third party that may set cookies: a
// notice says so until the visitor allows embeds, and playing counts as allowing them.
const VideoEmbed = (props: VideoEmbedProps) => {
  // No data: removed from the page since the sitemap was made.
  if (!props?.data) return null;
  const title = props?.data?.title;
  const address = props?.data?.url;
  if (!title || !address) return null;
  const video = parseVideo(address);
  if (!video) {
    console.warn(`[VideoEmbed] "${address}" isn't a YouTube or Vimeo video address`);
    return null;
  }

  const idSuffix = props?.data?.idSuffix ?? "";
  const heading = props?.data?.heading;
  const poster = props?.data?.poster;
  const caption = props?.data?.caption;
  const strings = props?.common?.strings;
  const lang = htmlLang(props?.common?.locale ?? DEFAULT_LOCALE);
  const waits = props?.common?.integrations?.consent?.banner ?? false;
  const provider = PROVIDER_NAMES[video.provider];
  const options: VideoEmbedOptions = { ...consentOptions(), idSuffix, title, waits };

  return (
    <section id={`video${idSuffix}`} className="py-20 px-6 bg-white">
      <div className="max-w-4xl mx-auto">
        {heading && (
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 tracking-tight mb-10 text-center">{heading}</h2>
        )}
        <figure>
          <div
            id={`video-frame${idSuffix}`}
            className="relative aspect-video rounded-2xl overflow-hidden bg-slate-900 shadow-xs"
          >
            {poster?.src && (
              <img
                src={poster.src}
                srcSet={poster.srcset}
                // The container is at most 56rem wide.
                sizes={poster.srcset ? "(min-width: 56rem) 896px, 100vw" : undefined}
                // The play button says what the video is.
                alt=""
                className="absolute inset-0 w-full h-full object-cover"
                loading="lazy"
                width={poster.width ?? 1280}
                height={poster.height ?? 720}
              />
            )}
            <a
              id={`video-play${idSuffix}`}
              href={videoWatchUrl(video)}
              data-src={videoEmbedUrl(video, lang)}
              aria-label={strings?.playVideo ? fill(strings.playVideo, { title }) : title}
              className="group absolute inset-0 flex items-center justify-center bg-black/20 hover:bg-black/30 transition-colors"
            >
              <span className="flex h-16 w-16 md:h-20 md:w-20 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-lg ring-4 ring-white/30 transition-transform group-hover:scale-105 group-focus-visible:ring-indigo-400">
                {/* The triangle points right in both directions: it is the symbol for play. */}
                <PlayIcon className="w-7 h-7 md:w-8 md:h-8 translate-x-0.5" />
              </span>
            </a>
            {waits && strings?.videoConsent && (
              <p
                id={`video-consent${idSuffix}`}
                className="absolute inset-x-0 bottom-0 bg-black/70 px-4 py-2 text-center text-xs text-white pointer-events-none"
              >
                {fill(strings.videoConsent, { provider })}
              </p>
            )}
          </div>
          {caption && (
            <figcaption className="mt-4 text-sm text-gray-600 text-center whitespace-pre-line">{caption}</figcaption>
          )}
        </figure>

        <Script id={`video-embed-script${idSuffix}`} options={options}>
          {(gDom: GDom, options: VideoEmbedOptions) => {
            const link = document.getElementById(`video-play${options.idSuffix}`);
            const frame = document.getElementById(`video-frame${options.idSuffix}`);
            if (!(link instanceof HTMLAnchorElement) || !frame) return;
            const notice = () => document.getElementById(`video-consent${options.idSuffix}`);

            if (options.waits) {
              const [version, ...categories] = (gDom.getCookie(options.cookie) ?? "").split(".");
              if (version === String(options.version) && categories.includes("embeds")) notice()?.remove();
              gDom.addEventListener(options.event, (event: Event) => {
                if ((event as CustomEvent<string[]>).detail?.includes("embeds")) notice()?.remove();
              });
            }

            link.addEventListener("click", (event) => {
              // A new tab or window (Ctrl, Cmd, Shift or the middle button) opens YouTube or Vimeo.
              if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
              event.preventDefault();
              // Playing allows embeds, as the map's Load map does.
              if (options.waits) {
                (gDom as GDom & { streakConsent?: { grant: (category: string) => void } }).streakConsent?.grant("embeds");
              }
              const player = document.createElement("iframe");
              player.src = link.dataset.src ?? "";
              player.title = options.title;
              player.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
              player.allowFullscreen = true;
              // YouTube refuses to play without the page's origin.
              player.referrerPolicy = "strict-origin-when-cross-origin";
              player.className = "absolute inset-0 w-full h-full border-0";
              frame.replaceChildren(player);
              player.focus();
            });
          }}
        </Script>
      </div>
    </section>
  );
};

export default VideoEmbed;
