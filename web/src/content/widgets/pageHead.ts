import { defineWidget } from "../defineWidget";

export default defineWidget({
  name: "pageHead",
  fields: {
    title: { type: "string", required: true },
    description: { type: "text", required: true },
  },
});
