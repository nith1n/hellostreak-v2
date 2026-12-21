import type { JSX } from "streak-forge/jsx-runtime";
import { Script, type GDom } from "streak-forge/components";
import type { WidgetData } from "../content/defineWidget";
import { DEFAULT_LOCALE, htmlLang } from "../content/locales";
import type definition from "../content/widgets/contactForm";
import { HONEYPOT, TURNSTILE_FIELD, TURNSTILE_SCRIPT, type FormTarget } from "../integrations/forms";
import type { SiteCommon } from "../lib/siteCommon";

type ContactFormProps = { data?: WidgetData<typeof definition>; common?: Partial<SiteCommon> };

/** What the form's Script gets. */
export interface ContactFormOptions {
  idSuffix: string;
  /** Where the answers go; none without FORM_PROVIDER. */
  target: FormTarget | null;
  honeypot: string;
  /** Turnstile's script, when TURNSTILE_SITE_KEY is set. */
  turnstileScript: string | null;
  /** The field Turnstile adds to the form with its token. */
  turnstileField: string;
  strings: { required: string; invalidEmail: string; sending: string; error: string; verify: string };
}

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-900 outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 aria-[invalid=true]:border-red-500";

type FieldProps = { id: string; label?: string; optional?: string; children: JSX.Element };

// A label, the input (children) and the place for its error, which the Script fills in.
const Field = ({ id, label, optional, children }: FieldProps) => (
  <div className="flex flex-col gap-2">
    <label htmlFor={id} className="text-sm font-medium text-gray-700">
      {label}
      {optional && <span className="font-normal text-gray-500"> {optional}</span>}
    </label>
    {children}
    <p id={`${id}-error`} className="text-sm text-red-700" hidden />
  </div>
);

// A contact form. Its Script checks the answers, then sends them as JSON to the form provider set
// by FORM_PROVIDER (src/integrations/forms.ts) without leaving the page, and shows the thank-you
// message in its place. A hidden field catches bots: an answer with it filled in is not sent.
// With TURNSTILE_SITE_KEY, Cloudflare Turnstile's spam check is in the form, and its token is sent
// with the answers for the provider to check. Turnstile counts as necessary: it doesn't wait for
// cookie consent. It loads when the visitor first uses the form (a field's focus, a tap), not with
// the page, so a page view without the form used loads no Turnstile; its box has its height
// reserved, so it fills in without moving the button.
// Without FORM_PROVIDER the form is shown but can't send: it says so in the console.
const ContactForm = (props: ContactFormProps) => {
  // No data: removed from the page since the sitemap was made.
  if (!props?.data) return null;
  const button = props?.data?.button;
  const thanks = props?.data?.thanks;
  if (!button || !thanks) return null;

  const idSuffix = props?.data?.idSuffix ?? "";
  const id = (name: string) => `contact-form-${name}${idSuffix}`;
  const heading = props?.data?.heading;
  const intro = props?.data?.intro;
  const strings = props?.common?.strings;
  const integrations = props?.common?.integrations;
  const turnstileKey = integrations?.captcha?.turnstileSiteKey;
  const forms = integrations?.forms;
  if (!forms) console.warn("[ContactForm] FORM_PROVIDER isn't set: the form is shown but can't send");

  const options: ContactFormOptions = {
    idSuffix,
    target: forms ? { url: forms.url, fields: forms.fields } : null,
    honeypot: HONEYPOT,
    turnstileScript: turnstileKey ? TURNSTILE_SCRIPT : null,
    turnstileField: TURNSTILE_FIELD,
    strings: {
      required: strings?.formRequired ?? "",
      invalidEmail: strings?.formInvalidEmail ?? "",
      sending: strings?.formSending ?? "",
      error: strings?.formError ?? "",
      verify: strings?.formVerify ?? "",
    },
  };

  return (
    <section id={`contact-form${idSuffix}`} className="min-h-screen flex flex-col justify-center py-20 px-6 bg-white">
      <div className="w-full max-w-2xl mx-auto">
        {heading && (
          <h2
            id={id("heading")}
            className="text-3xl md:text-4xl font-bold text-gray-900 tracking-tight mb-4 text-center"
          >
            {heading}
          </h2>
        )}
        {intro && <p className="text-gray-600 leading-relaxed text-center whitespace-pre-line mb-10">{intro}</p>}

        <form
          id={id("form")}
          noValidate
          aria-labelledby={heading ? id("heading") : undefined}
          className="flex flex-col gap-6 rounded-2xl border border-gray-100 bg-gray-50 p-6 md:p-8"
        >
          <div className="grid gap-6 md:grid-cols-2">
            <Field id={id("name")} label={strings?.formName}>
              <input
                id={id("name")}
                name="name"
                type="text"
                autoComplete="name"
                required
                data-field
                className={inputClass}
              />
            </Field>
            <Field id={id("email")} label={strings?.formEmail}>
              <input
                id={id("email")}
                name="email"
                type="email"
                autoComplete="email"
                required
                data-field
                // Addresses read left to right on Arabic pages too.
                dir="ltr"
                className={`${inputClass} rtl:text-right`}
              />
            </Field>
          </div>
          {props?.data?.askPhone && (
            <Field id={id("phone")} label={strings?.formPhone} optional={strings?.formOptional}>
              <input
                id={id("phone")}
                name="phone"
                type="tel"
                autoComplete="tel"
                data-field
                dir="ltr"
                className={`${inputClass} rtl:text-right`}
              />
            </Field>
          )}
          <Field id={id("message")} label={strings?.formMessage}>
            <textarea id={id("message")} name="message" rows={5} required data-field className={inputClass} />
          </Field>

          {/* For bots: hidden from people (clipped to nothing, not off screen, which scrolls right-to-left pages) and out of the tab order. */}
          <div aria-hidden="true" className="sr-only">
            <input name={HONEYPOT} type="text" tabIndex={-1} autoComplete="off" />
          </div>

          {turnstileKey && (
            // Turnstile's widget is 65–72px tall: the space is kept for it before it loads.
            <div
              id={id("turnstile")}
              className="cf-turnstile min-h-[72px]"
              data-sitekey={turnstileKey}
              data-language={htmlLang(props?.common?.locale ?? DEFAULT_LOCALE).toLowerCase()}
            />
          )}

          <p id={id("error")} role="alert" className="text-sm text-red-700" hidden />
          <div className="flex items-center gap-4">
            <button
              id={id("send")}
              type="submit"
              className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors"
            >
              {button}
            </button>
            <p id={id("status")} role="status" className="text-sm text-gray-600" />
          </div>
        </form>

        <div
          id={id("thanks")}
          tabIndex={-1}
          hidden
          className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 md:p-8 text-emerald-900 whitespace-pre-line outline-none"
        >
          {thanks}
        </div>

        <Script id={`contact-form-script${idSuffix}`} options={options}>
          {(gDom: GDom, options: ContactFormOptions) => {
            const id = (name: string) => `contact-form-${name}${options.idSuffix}`;
            const form = document.getElementById(id("form"));
            if (!(form instanceof HTMLFormElement)) return;
            const button = document.getElementById(id("send")) as HTMLButtonElement | null;
            const status = document.getElementById(id("status"));
            const error = document.getElementById(id("error"));
            const thanks = document.getElementById(id("thanks"));
            const turnstile = () =>
              (gDom as GDom & { turnstile?: { reset: (box?: Element) => void; render: (box: Element) => void } })
                .turnstile;
            const turnstileBox = document.getElementById(id("turnstile"));

            // Turnstile loads on the first use of the form. Its script renders every .cf-turnstile box
            // on the page when it loads; once loaded (an earlier page of this visit), this box is
            // rendered by hand.
            const loadTurnstile = () => {
              if (!options.turnstileScript || !turnstileBox) return;
              const loaded = turnstile();
              if (loaded) {
                if (!turnstileBox.firstElementChild) loaded.render(turnstileBox);
                return;
              }
              if (document.getElementById("turnstile-script")) return;
              const script = document.createElement("script");
              script.id = "turnstile-script";
              script.src = options.turnstileScript;
              script.async = true;
              script.defer = true;
              document.head.appendChild(script);
            };
            form.addEventListener("focusin", loadTurnstile, { once: true });
            form.addEventListener("pointerdown", loadTurnstile, { once: true });

            const inputs = Array.from(form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[data-field]"));
            const problem = (input: HTMLInputElement | HTMLTextAreaElement) => {
              const value = input.value.trim();
              if (input.required && !value) return options.strings.required;
              if (input.type === "email" && value && input.validity.typeMismatch) return options.strings.invalidEmail;
              return "";
            };
            // Shows the field's error, if it has one; true when it has none.
            const check = (input: HTMLInputElement | HTMLTextAreaElement) => {
              const message = problem(input);
              const place = document.getElementById(`${input.id}-error`);
              input.setAttribute("aria-invalid", message ? "true" : "false");
              if (message && place) input.setAttribute("aria-describedby", place.id);
              else input.removeAttribute("aria-describedby");
              if (place) {
                place.textContent = message;
                place.hidden = !message;
              }
              return !message;
            };
            // After a first try, a field is checked again as the visitor leaves it.
            inputs.forEach((input) =>
              input.addEventListener("blur", () => {
                if (input.hasAttribute("aria-invalid")) check(input);
              }),
            );

            const sending = (on: boolean) => {
              if (button) button.disabled = on;
              if (status) status.textContent = on ? options.strings.sending : "";
            };
            const sent = () => {
              form.hidden = true;
              if (thanks) {
                thanks.hidden = false;
                thanks.focus();
              }
            };
            const failed = () => {
              if (error) {
                error.textContent = options.strings.error;
                error.hidden = false;
              }
              if (turnstileBox?.firstElementChild) turnstile()?.reset(turnstileBox);
            };

            form.addEventListener("submit", async (event) => {
              event.preventDefault();
              if (button?.disabled) return;
              const invalid = inputs.filter((input) => !check(input));
              if (invalid.length > 0) {
                invalid[0]?.focus();
                return;
              }
              if (error) error.hidden = true;
              const answers: Record<string, string> = {};
              new FormData(form).forEach((value, name) => {
                answers[name] = String(value).trim();
              });
              // A bot filled in the hidden field: it sees the thank-you message, nothing is sent.
              if (answers[options.honeypot]) {
                sent();
                return;
              }
              delete answers[options.honeypot];
              // Sent before Turnstile has given its token (it hasn't loaded, or is still checking):
              // the provider would refuse it, so the visitor is asked to wait and send again.
              if (options.turnstileScript && !answers[options.turnstileField]) {
                loadTurnstile();
                if (error) {
                  error.textContent = options.strings.verify;
                  error.hidden = false;
                }
                return;
              }
              if (!options.target) {
                console.error("[ContactForm] FORM_PROVIDER isn't set: the form has nowhere to send its answers");
                failed();
                return;
              }
              sending(true);
              try {
                const response = await fetch(options.target.url, {
                  method: "POST",
                  headers: { "Content-Type": "application/json", Accept: "application/json" },
                  body: JSON.stringify({ ...options.target.fields, ...answers }),
                });
                if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
                sent();
              } catch (problem) {
                console.error("[ContactForm] couldn't send the form:", problem);
                failed();
              } finally {
                sending(false);
              }
            });
          }}
        </Script>
      </div>
    </section>
  );
};

export default ContactForm;
