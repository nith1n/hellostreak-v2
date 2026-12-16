import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { Script } from "streak-forge/components";
import { parseVideo, videoEmbedUrl, videoWatchUrl } from "../integrations/video";
import { siteCommon } from "../lib/siteCommon";
import VideoEmbed, { type VideoEmbedOptions } from "../widgets/VideoEmbed";

let warn: ReturnType<typeof spyOn<Console, "warn">>;
beforeEach(() => {
  warn = spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

const ID = "dQw4w9WgXcQ";

describe("video addresses", () => {
  test("YouTube watch, share, embed, shorts and nocookie addresses", () => {
    for (const address of [
      `https://www.youtube.com/watch?v=${ID}`,
      `https://m.youtube.com/watch?v=${ID}&list=x`,
      `https://youtu.be/${ID}`,
      `https://www.youtube.com/embed/${ID}`,
      `https://www.youtube.com/shorts/${ID}`,
      `https://www.youtube-nocookie.com/embed/${ID}`,
      ` https://youtube.com/live/${ID} `,
    ]) {
      expect(parseVideo(address)).toEqual({ provider: "youtube", id: ID, start: undefined });
    }
  });

  test("a start time, in seconds or 1m30s", () => {
    expect(parseVideo(`https://youtu.be/${ID}?t=90`)?.start).toBe(90);
    expect(parseVideo(`https://www.youtube.com/watch?v=${ID}&t=1m30s`)?.start).toBe(90);
    expect(parseVideo(`https://www.youtube.com/embed/${ID}?start=42`)?.start).toBe(42);
    expect(parseVideo(`https://vimeo.com/76979871#t=1m5s`)?.start).toBe(65);
    expect(parseVideo(`https://youtu.be/${ID}?t=soon`)?.start).toBeUndefined();
  });

  test("Vimeo addresses, with an unlisted video's hash", () => {
    expect(parseVideo("https://vimeo.com/76979871")).toEqual({ provider: "vimeo", id: "76979871", start: undefined });
    expect(parseVideo("https://vimeo.com/76979871/abc123ef")).toMatchObject({ id: "76979871", hash: "abc123ef" });
    expect(parseVideo("https://player.vimeo.com/video/76979871?h=abc123ef")).toMatchObject({ id: "76979871", hash: "abc123ef" });
  });

  test("anything else is no video", () => {
    for (const address of [
      undefined,
      "",
      "not a url",
      "https://example.com/watch?v=" + ID,
      "https://www.youtube.com/watch?v=short",
      "https://www.youtube.com/@channel",
      "https://vimeo.com/channels/staffpicks",
      `javascript:alert(1)//youtu.be/${ID}`,
    ]) {
      expect(parseVideo(address)).toBeUndefined();
    }
  });

  test("watch and embed URLs, in the providers' privacy modes, playing at once", () => {
    const youtube = { provider: "youtube" as const, id: ID, start: 90 };
    expect(videoWatchUrl(youtube)).toBe(`https://www.youtube.com/watch?v=${ID}&t=90`);
    expect(videoEmbedUrl(youtube, "ar-AE")).toBe(
      `https://www.youtube-nocookie.com/embed/${ID}?autoplay=1&rel=0&start=90&hl=ar-AE`,
    );
    const vimeo = { provider: "vimeo" as const, id: "76979871", hash: "abc", start: 5 };
    expect(videoWatchUrl(vimeo)).toBe("https://vimeo.com/76979871/abc#t=5s");
    expect(videoEmbedUrl(vimeo)).toBe("https://player.vimeo.com/video/76979871?h=abc&autoplay=1&dnt=1#t=5s");
  });
});

// The elements of a widget's tree, without a DOM; the widget's own components are rendered.
type Node = { type?: unknown; props?: Record<string, unknown> } | string | number | boolean | null | undefined | Node[];
const elements = (node: Node): { type?: unknown; props: Record<string, unknown> }[] => {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!node || typeof node !== "object") return [];
  if (typeof node.type === "function" && node.type !== Script) {
    return elements((node.type as (props: unknown) => Node)(node.props ?? {}));
  }
  return [{ type: node.type, props: node.props ?? {} }, ...elements(node.props?.children as Node)];
};

const common = (banner = false) => {
  const base = siteCommon(undefined, "ar-ae");
  return { ...base, integrations: { ...base.integrations, consent: { banner } } };
};
const data = { url: `https://youtu.be/${ID}`, title: "Our office" };
const byId = (tree: Node, id: string) => elements(tree).find(({ props }) => props.id === id);

describe("VideoEmbed", () => {
  test("no player in the page: a play link to the video, with the embed for the Script", () => {
    const tree = VideoEmbed({ data, common: common() });
    expect(elements(tree).some(({ type }) => type === "iframe")).toBe(false);
    const play = byId(tree, "video-play")?.props;
    expect(play?.href).toBe(`https://www.youtube.com/watch?v=${ID}`);
    expect(play?.["data-src"]).toBe(`https://www.youtube-nocookie.com/embed/${ID}?autoplay=1&rel=0&hl=ar-AE`);
    expect(play?.["aria-label"]).toBe("تشغيل الفيديو: Our office");
    const options = byId(tree, "video-embed-script")?.props.options as VideoEmbedOptions;
    expect(options).toMatchObject({ idSuffix: "", title: "Our office", waits: false, cookie: "consent" });
    expect(byId(tree, "video-consent")).toBeUndefined();
  });

  test("with the cookie banner, a notice names the provider", () => {
    const tree = VideoEmbed({ data: { ...data, url: "https://vimeo.com/76979871" }, common: common(true) });
    expect(String(byId(tree, "video-consent")?.props.children)).toContain("Vimeo");
    expect((byId(tree, "video-embed-script")?.props.options as VideoEmbedOptions).waits).toBe(true);
  });

  test("the poster, the heading and the caption when given", () => {
    const tree = VideoEmbed({
      data: { ...data, heading: "Watch", caption: "A tour.", poster: { src: "/images/poster.jpg" } },
      common: common(),
    });
    const img = elements(tree).find(({ type }) => type === "img");
    expect(img?.props.src).toBe("/images/poster.jpg");
    expect(img?.props.alt).toBe("");
    expect(elements(tree).some(({ type }) => type === "h2")).toBe(true);
    expect(elements(tree).some(({ type }) => type === "figcaption")).toBe(true);
  });

  test("a second video's ids end with its suffix", () => {
    const tree = VideoEmbed({ data: { ...data, idSuffix: "-2" }, common: common(true) });
    const ids = elements(tree).map(({ props }) => props.id).filter(Boolean);
    expect(ids).toEqual(
      expect.arrayContaining(["video-2", "video-frame-2", "video-play-2", "video-consent-2", "video-embed-script-2"]),
    );
  });

  test("nothing without data, a title or a video address it knows, which warns", () => {
    expect(VideoEmbed({ common: common() })).toBeNull();
    expect(VideoEmbed({ data: { ...data, title: "" }, common: common() })).toBeNull();
    expect(warn).not.toHaveBeenCalled();
    expect(VideoEmbed({ data: { ...data, url: "https://example.com/video" }, common: common() })).toBeNull();
    expect(warn).toHaveBeenCalled();
  });
});
