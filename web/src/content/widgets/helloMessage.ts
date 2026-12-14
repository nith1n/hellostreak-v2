import { defineWidget } from "../defineWidget";

export default defineWidget({
  name: "helloMessage",
  fields: {
    quote: { type: "text", required: true },
    author: { type: "string" },
    bonusFact: { type: "text" },
  },
  defaults: { author: { "en-ae": "Streak.js Team", "ar-ae": "فريق Streak.js" } },
});
