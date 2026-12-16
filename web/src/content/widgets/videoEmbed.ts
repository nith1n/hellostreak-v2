import { defineWidget } from "../defineWidget";

// A YouTube or Vimeo video, loaded only when the visitor plays it; see docs/integrations.md.
export default defineWidget({
  name: "videoEmbed",
  fields: {
    heading: { type: "string" },
    url: {
      type: "url",
      required: true,
      description: "The video's YouTube or Vimeo address, such as https://www.youtube.com/watch?v=… or https://vimeo.com/….",
    },
    title: {
      type: "string",
      required: true,
      description: "What the video is: read by screen readers on the play button and the player.",
    },
    poster: { type: "image", description: "Shown until the video plays. Empty: a dark frame with the play button." },
    caption: { type: "text" },
  },
});
