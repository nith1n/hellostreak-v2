// YouTube and Vimeo videos from the address an editor pastes: which video it is, and the URLs to
// watch it and to embed it. URLs only, built at render time.
// Embeds use the providers' privacy modes: youtube-nocookie.com, and Vimeo's dnt=1.

export type VideoProvider = "youtube" | "vimeo";

export interface VideoRef {
  provider: VideoProvider;
  id: string;
  /** Vimeo's hash of an unlisted video. */
  hash?: string;
  /** Where to start, in seconds. */
  start?: number;
}

export const PROVIDER_NAMES: Record<VideoProvider, string> = { youtube: "YouTube", vimeo: "Vimeo" };

const YOUTUBE_ID = /^[\w-]{11}$/;

/** "90", "90s", "1m30s" or "1h2m3s" in seconds; undefined for anything else. */
const seconds = (value: string | null): number | undefined => {
  if (!value) return undefined;
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(value);
  if (!match) return undefined;
  const [, h = "0", m = "0", s = "0"] = match;
  const total = Number(h) * 3600 + Number(m) * 60 + Number(s);
  return total > 0 ? total : undefined;
};

/** The video an address points at: a YouTube or Vimeo watch, share or embed URL. */
export const parseVideo = (address: string | undefined): VideoRef | undefined => {
  let url: URL;
  try {
    url = new URL((address ?? "").trim());
  } catch {
    return undefined;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
  const host = url.hostname.replace(/^(www\.|m\.)/, "");
  const parts = url.pathname.split("/").filter(Boolean);
  const start = seconds(url.searchParams.get("t") ?? url.searchParams.get("start"));

  if (host === "youtu.be" || host === "youtube.com" || host === "youtube-nocookie.com") {
    const id =
      host === "youtu.be"
        ? parts[0]
        : parts[0] === "watch"
          ? url.searchParams.get("v")
          : ["embed", "shorts", "live", "v"].includes(parts[0] ?? "")
            ? parts[1]
            : undefined;
    return id && YOUTUBE_ID.test(id) ? { provider: "youtube", id, start } : undefined;
  }

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const rest = host === "player.vimeo.com" && parts[0] === "video" ? parts.slice(1) : parts;
    const [id, hash] = rest;
    if (!id || !/^\d+$/.test(id)) return undefined;
    const h = url.searchParams.get("h") ?? (hash && /^[\da-f]+$/i.test(hash) ? hash : undefined);
    const vimeoStart = seconds(url.hash.match(/^#t=(.+)$/)?.[1] ?? null) ?? start;
    return { provider: "vimeo", id, ...(h ? { hash: h } : {}), start: vimeoStart };
  }

  return undefined;
};

const query = (values: Record<string, string | number | undefined>) =>
  new URLSearchParams(
    Object.entries(values).flatMap(([name, value]) => (value === undefined || value === "" ? [] : [[name, String(value)]])),
  ).toString();

/** The URL of the video's page on YouTube or Vimeo: the link that works without JavaScript. */
export const videoWatchUrl = ({ provider, id, hash, start }: VideoRef): string =>
  provider === "youtube"
    ? `https://www.youtube.com/watch?${query({ v: id, t: start })}`
    : `https://vimeo.com/${id}${hash ? `/${hash}` : ""}${start ? `#t=${start}s` : ""}`;

/** The URL of an iframe that plays the video at once, with the player's labels in lang ("ar-AE"). */
export const videoEmbedUrl = ({ provider, id, hash, start }: VideoRef, lang?: string): string =>
  provider === "youtube"
    ? `https://www.youtube-nocookie.com/embed/${id}?${query({ autoplay: 1, rel: 0, start, hl: lang })}`
    : `https://player.vimeo.com/video/${id}?${query({ h: hash, autoplay: 1, dnt: 1 })}${start ? `#t=${start}s` : ""}`;
