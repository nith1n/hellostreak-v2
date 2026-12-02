import { defineWidget } from "../defineWidget";

export default defineWidget({
  name: "helloDynamicScript",
  fields: {
    label: { type: "string", required: true },
    count: { type: "number" },
  },
});
