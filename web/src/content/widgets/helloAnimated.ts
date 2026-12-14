import { defineWidget } from "../defineWidget";

export default defineWidget({
  name: "helloAnimated",
  fields: {
    words: {
      type: "strings",
      required: true,
      description: "The headline cycles through these.",
    },
    cards: {
      type: "list",
      required: true,
      of: {
        icon: { type: "string", required: true, localized: false, description: "An emoji." },
        title: { type: "string", required: true },
        description: { type: "text", required: true },
      },
    },
    animationDuration: { type: "number", description: "Seconds." },
  },
  defaults: { animationDuration: 0.65 },
});
