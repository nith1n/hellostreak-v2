import { defineWidget } from "../defineWidget";

// A contact form: name, email, an optional phone number and a message, sent without leaving the
// page to the form provider set by FORM_PROVIDER; see docs/integrations.md.
export default defineWidget({
  name: "contactForm",
  fields: {
    heading: { type: "string" },
    intro: { type: "text" },
    askPhone: { type: "boolean", description: "Ask for a phone number too (optional for the visitor)." },
    button: { type: "string", required: true, description: "The send button." },
    thanks: { type: "text", required: true, description: "Shown in place of the form once it is sent." },
  },
});
