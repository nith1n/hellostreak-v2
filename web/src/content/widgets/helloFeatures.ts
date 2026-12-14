import { defineWidget } from "../defineWidget";

export default defineWidget({
  name: "helloFeatures",
  fields: {
    heading: { type: "string", required: true },
    features: {
      type: "list",
      required: true,
      of: {
        title: { type: "string", required: true },
        description: { type: "text", required: true },
        image: { type: "image", required: true },
      },
    },
    moreLabel: { type: "string", description: "The button under the cards that opens a panel. No button without it." },
    moreHeading: { type: "string", description: "The panel's heading." },
    moreSteps: { type: "strings", description: "The panel's numbered steps." },
  },
});
