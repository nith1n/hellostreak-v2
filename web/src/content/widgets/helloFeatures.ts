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
  },
});
