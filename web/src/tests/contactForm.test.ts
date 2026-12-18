import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { Script } from "streak-forge/components";
import { HONEYPOT, TURNSTILE_FIELD, TURNSTILE_SCRIPT } from "../integrations/forms";
import { siteCommon } from "../lib/siteCommon";
import ContactForm, { type ContactFormOptions } from "../widgets/ContactForm";

let warn: ReturnType<typeof spyOn<Console, "warn">>;
beforeEach(() => {
  warn = spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

// The elements of a widget's tree, without a DOM.
type Node = { type?: unknown; props?: Record<string, unknown> } | string | number | boolean | null | undefined | Node[];
const elements = (node: Node): { type?: unknown; props: Record<string, unknown> }[] => {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!node || typeof node !== "object") return [];
  // The widget's own components (Field) are rendered here, as streak-forge would; Script is kept.
  if (typeof node.type === "function" && node.type !== Script)
    return elements((node.type as (props: unknown) => Node)(node.props ?? {}));
  return [{ type: node.type, props: node.props ?? {} }, ...elements(node.props?.children as Node)];
};

const data = { button: "Send", thanks: "Thanks!" };
const common = (forms?: { url: string; fields?: Record<string, string> }, turnstileSiteKey?: string) => {
  const base = siteCommon(undefined, "ar-ae");
  return {
    ...base,
    integrations: {
      ...base.integrations,
      captcha: { turnstileSiteKey },
      forms: forms && { provider: "example", ...forms },
    },
  };
};
const byId = (tree: Node, id: string) => elements(tree).find(({ props }) => props.id === id);
const optionsOf = (tree: Node, idSuffix = "") =>
  byId(tree, `contact-form-script${idSuffix}`)?.props.options as ContactFormOptions | undefined;

describe("ContactForm", () => {
  test("name, email and message, each labelled, required and with a place for its error", () => {
    const tree = ContactForm({ data, common: common() });
    for (const name of ["name", "email", "message"]) {
      const field = byId(tree, `contact-form-${name}`);
      expect(field?.props.name).toBe(name);
      expect(field?.props.required).toBe(true);
      expect(
        elements(tree).some(({ type, props }) => type === "label" && props.htmlFor === `contact-form-${name}`),
      ).toBe(true);
      expect(byId(tree, `contact-form-${name}-error`)?.props.hidden).toBe(true);
    }
    expect(byId(tree, "contact-form-email")?.props.type).toBe("email");
    expect(byId(tree, "contact-form-form")?.props.noValidate).toBe(true);
    expect(byId(tree, "contact-form-error")?.props.role).toBe("alert");
    expect(byId(tree, "contact-form-status")?.props.role).toBe("status");
    expect(byId(tree, "contact-form-thanks")?.props.hidden).toBe(true);
  });

  test("a phone number only when asked for, and optional", () => {
    expect(byId(ContactForm({ data, common: common() }), "contact-form-phone")).toBeUndefined();
    const phone = byId(ContactForm({ data: { ...data, askPhone: true }, common: common() }), "contact-form-phone");
    expect(phone?.props.type).toBe("tel");
    expect(phone?.props.required).toBeUndefined();
  });

  test("a hidden field for bots, out of the tab order", () => {
    const honeypot = elements(ContactForm({ data, common: common() })).find(({ props }) => props.name === HONEYPOT);
    expect(honeypot?.props.tabIndex).toBe(-1);
  });

  test("the Script gets the provider's target and the page's strings", () => {
    const tree = ContactForm({ data, common: common({ url: "https://forms.example.com", fields: { key: "k" } }) });
    expect(optionsOf(tree)).toMatchObject({
      idSuffix: "",
      target: { url: "https://forms.example.com", fields: { key: "k" } },
      honeypot: HONEYPOT,
      turnstileScript: null,
      strings: { sending: "جارٍ الإرسال…" },
    });
    expect(warn).not.toHaveBeenCalled();
  });

  test("without FORM_PROVIDER the form is shown, with no target, and a warning", () => {
    const tree = ContactForm({ data, common: common() });
    expect(optionsOf(tree)?.target).toBeNull();
    expect(byId(tree, "contact-form-form")).toBeDefined();
    expect(warn).toHaveBeenCalled();
  });

  test("Turnstile's check, in the page's language, with its height kept, with TURNSTILE_SITE_KEY", () => {
    const tree = ContactForm({ data, common: common(undefined, "site-key") });
    const check = byId(tree, "contact-form-turnstile");
    expect(String(check?.props.className).split(" ")).toEqual(["cf-turnstile", "min-h-[72px]"]);
    expect(check?.props["data-sitekey"]).toBe("site-key");
    expect(check?.props["data-language"]).toBe("ar-ae");
    expect(optionsOf(tree)).toMatchObject({
      turnstileScript: TURNSTILE_SCRIPT,
      turnstileField: TURNSTILE_FIELD,
      strings: { verify: "يُرجى الانتظار حتى يكتمل التحقق الأمني فوق الزر، ثم أعد الإرسال." },
    });
    expect(byId(ContactForm({ data, common: common() }), "contact-form-turnstile")).toBeUndefined();
  });

  test("a second form's ids end with its suffix", () => {
    const tree = ContactForm({ data: { ...data, idSuffix: "-2", heading: "Write" }, common: common() });
    const ids = elements(tree)
      .map(({ props }) => props.id)
      .filter(Boolean);
    expect(ids).toEqual(
      expect.arrayContaining([
        "contact-form-2",
        "contact-form-heading-2",
        "contact-form-form-2",
        "contact-form-name-2",
        "contact-form-script-2",
      ]),
    );
    expect(optionsOf(tree, "-2")?.idSuffix).toBe("-2");
  });

  test("nothing without data, a button or a thank-you message", () => {
    expect(ContactForm({ common: common() })).toBeNull();
    expect(ContactForm({ data: { thanks: "Thanks!" } as typeof data, common: common() })).toBeNull();
    expect(ContactForm({ data: { button: "Send" } as typeof data, common: common() })).toBeNull();
  });
});
