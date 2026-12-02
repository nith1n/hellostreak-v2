import { defineWidget } from "../defineWidget";

export default defineWidget({
  name: "helloTerminal",
  fields: {
    promptLabel: { type: "string" },
    lines: { type: "strings", required: true },
    typeSpeedMs: { type: "number", description: "Milliseconds per character." },
  },
  defaults: { promptLabel: "streak@forge", typeSpeedMs: 22 },
});
