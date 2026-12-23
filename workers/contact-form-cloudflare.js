// ============================================================================
// contact-form-cloudflare.js — receives the site's contact form
// (web/src/widgets/ContactForm.tsx) and emails it to the business through Cloudflare's Email Service.
//
// The form is on a static page, so it can hold no secret: this Worker is where the secrets and the
// checks are. Who the email goes to, who it is from and its subject never come from the request, so
// the Worker can only email the business.
//
// There is one Worker per email service, each a file of its own with no imports: the IaC uploads it
// as it is. The checks before sending are the same in each; contact-form-checks.ts tests them.
//
// Contract:
//   POST / with a JSON body from an allowed origin:
//     { name?, email, phone?, message, "cf-turnstile-response"?, locale?, page? }
//   (turnstileToken is read too, for forms that send the token under that name.)
//   Response: 200 { success: true }, or 4xx/5xx { success: false, error, fields? } where error is a
//   code (invalid_fields, captcha_failed, rate_limited…) and fields names each invalid field
//   ({ email: "invalid" }). No sentences: the form shows its own text, in the page's language.
//
// Deployed from .github/iac-config.json (worker_script_path "../workers/contact-form-cloudflare.js",
// relative to the checked-out infra repo). Guide: docs/contact-worker.md.
//
// Bindings:
//   CF_TURNSTILE_SECRET_KEY  (secret)      — Turnstile's secret key, the pair of the site's TURNSTILE_SITE_KEY
//   ALLOWED_ORIGINS          (env var)     — the site's origins, separated by commas
//                                            (https://www.example.com,http://localhost:3690)
//   TURNSTILE                (env var, optional) — "off" accepts messages without the Turnstile
//                                            check, for a site without TURNSTILE_SITE_KEY. Without
//                                            it, a missing secret key is an error, not a skipped check.
//   EMAIL                    (send_email)  — Cloudflare Email Service; send_email_bindings [{ name: "EMAIL" }]
//   CONTACT_RECIPIENT_EMAIL  (env var)     — where the messages go; several separated by commas
//   CONTACT_SENDER_EMAIL     (env var)     — the From address, on a domain set up in Email Service
//   CONTACT_SITE_NAME        (env var, optional) — starts the subject: "[Example] Message from Ana"
// ============================================================================

const MAX_BODY_BYTES = 32 * 1024;
const LIMITS = { name: 100, email: 254, phone: 30, message: 5000, locale: 20, page: 500 };
const EMAIL_PATTERN = /^[^\s@<>(),;:"\[\]\\]+@[^\s@<>(),;:"\[\]\\]+\.[^\s@<>(),;:"\[\]\\]{2,}$/;
const PHONE_PATTERN = /^\+?[0-9\s\-().]{7,30}$/;
const HONEYPOT_FIELDS = ["website", "company_website"];

// A light brake on one visitor sending many messages: 5 every 10 minutes per IP. The count lives
// in this Worker instance only (instances come and go), so the zone's rate limiting rule from the
// IaC and Turnstile are what really stop floods.
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 5;
const sentBy = new Map();

const rateLimited = (ip, now = Date.now()) => {
  const record = sentBy.get(ip);
  if (!record || now > record.resetAt) {
    sentBy.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    if (sentBy.size > 10000) {
      for (const [key, value] of sentBy) if (now > value.resetAt) sentBy.delete(key);
    }
    return false;
  }
  record.count += 1;
  return record.count > RATE_MAX;
};

const list = (value) =>
  String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const allowedOrigin = (request, env) => {
  const origin = request.headers.get("Origin") || "";
  return origin && list(env.ALLOWED_ORIGINS).includes(origin) ? origin : "";
};

const corsHeaders = (origin) => ({
  ...(origin ? { "Access-Control-Allow-Origin": origin } : {}),
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept",
  "Access-Control-Max-Age": "86400",
  Vary: "Origin",
});

const reply = (origin, status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(origin) },
  });

const text = (value) => (typeof value === "string" ? value.trim() : "");

// One line, for an email header or a one-line field: no line breaks or control characters.
const oneLine = (value) => value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim();

const escapeHtml = (value) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** The answers, cleaned, and the fields that are wrong. */
const readAnswers = (payload) => {
  const answers = {
    name: oneLine(text(payload.name)),
    email: oneLine(text(payload.email)).toLowerCase(),
    phone: oneLine(text(payload.phone)),
    message: text(payload.message).replace(/\r\n?/g, "\n"),
    locale: oneLine(text(payload.locale)),
    page: oneLine(text(payload.page)),
  };
  const fields = {};
  for (const [name, max] of Object.entries(LIMITS)) {
    if (answers[name].length > max) fields[name] = "too_long";
  }
  if (!answers.email) fields.email = "required";
  else if (!fields.email && !EMAIL_PATTERN.test(answers.email)) fields.email = "invalid";
  if (!answers.message) fields.message = "required";
  if (answers.phone && !fields.phone) {
    const digits = answers.phone.replace(/\D/g, "").length;
    if (!PHONE_PATTERN.test(answers.phone) || digits < 7 || digits > 15) fields.phone = "invalid";
  }
  if (answers.page && !/^https?:\/\//.test(answers.page)) answers.page = "";
  return { answers, fields };
};

const verifyTurnstile = async (secret, token, ip) => {
  if (!token || token.length > 2048) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.append("remoteip", ip);
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const result = await response.json();
    return result?.success === true;
  } catch (error) {
    console.error("[contact-form] Turnstile check failed:", error);
    return false;
  }
};

const ROWS = [
  ["Name", "name"],
  ["Email", "email"],
  ["Phone", "phone"],
  ["Page", "page"],
  ["Language", "locale"],
];

const emailText = (answers, sentAt) =>
  [
    ...ROWS.filter(([, key]) => answers[key]).map(([label, key]) => `${label}: ${answers[key]}`),
    `Sent: ${sentAt}`,
    "",
    answers.message,
  ].join("\n");

const emailHtml = (answers, sentAt) => {
  const rows = ROWS.filter(([, key]) => answers[key])
    .map(
      ([label, key]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#6b7280;vertical-align:top">${label}</td><td style="padding:6px 0">${escapeHtml(answers[key])}</td></tr>`,
    )
    .join("");
  return `<!DOCTYPE html><html><body style="font-family:-apple-system,'Segoe UI',Roboto,sans-serif;color:#111827;line-height:1.5">
<table style="border-collapse:collapse;font-size:14px">${rows}<tr><td style="padding:6px 12px 6px 0;color:#6b7280">Sent</td><td style="padding:6px 0">${escapeHtml(sentAt)}</td></tr></table>
<div style="margin-top:16px;padding:12px 16px;background:#f9fafb;border-left:4px solid #6366f1;white-space:pre-wrap">${escapeHtml(answers.message)}</div>
</body></html>`;
};

// The env values sending needs, and whether they are set.
const NEEDS = "CONTACT_RECIPIENT_EMAIL, CONTACT_SENDER_EMAIL and the EMAIL binding";
const configured = (env) =>
  list(env.CONTACT_RECIPIENT_EMAIL).length > 0 &&
  Boolean(text(env.CONTACT_SENDER_EMAIL)) &&
  typeof env.EMAIL?.send === "function";

/** Emails one message. */
const send = async (env, answers, sentAt) => {
  const siteName = oneLine(text(env.CONTACT_SITE_NAME));
  const subject = `${siteName ? `[${siteName}] ` : ""}Message from ${answers.name || answers.email}`;
  await env.EMAIL.send({
    to: list(env.CONTACT_RECIPIENT_EMAIL),
    from: text(env.CONTACT_SENDER_EMAIL),
    replyTo: answers.email,
    subject: oneLine(subject).slice(0, 200),
    text: emailText(answers, sentAt),
    html: emailHtml(answers, sentAt),
  });
};

export default {
  async fetch(request, env) {
    const origin = allowedOrigin(request, env);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: origin ? 204 : 403, headers: corsHeaders(origin) });
    }
    if (request.method !== "POST") return reply(origin, 405, { success: false, error: "method_not_allowed" });
    // Browsers always send Origin on a cross-site POST. Not proof against scripts (they can set
    // it), but it keeps other sites' pages from using this Worker.
    if (!origin) return reply(origin, 403, { success: false, error: "origin_not_allowed" });

    const turnstileOff = text(env.TURNSTILE) === "off";
    const secret = text(env.CF_TURNSTILE_SECRET_KEY);
    if (!configured(env) || (!secret && !turnstileOff)) {
      console.error(`[contact-form] not configured: needs ${NEEDS}, and CF_TURNSTILE_SECRET_KEY (or TURNSTILE=off)`);
      return reply(origin, 500, { success: false, error: "not_configured" });
    }

    if (!/^application\/json\b/i.test(request.headers.get("Content-Type") || "")) {
      return reply(origin, 415, { success: false, error: "unsupported_media_type" });
    }
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return reply(origin, 413, { success: false, error: "too_large" });
    let payload;
    try {
      payload = JSON.parse(raw);
    } catch {
      payload = undefined;
    }
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return reply(origin, 400, { success: false, error: "invalid_json" });
    }

    // A bot filled in the field people don't see: it is told the message was sent.
    if (HONEYPOT_FIELDS.some((name) => text(payload[name]))) return reply(origin, 200, { success: true });

    const ip = request.headers.get("CF-Connecting-IP") || "";
    if (rateLimited(ip || "unknown")) return reply(origin, 429, { success: false, error: "rate_limited" });

    if (!turnstileOff) {
      const token = text(payload["cf-turnstile-response"]) || text(payload.turnstileToken);
      if (!(await verifyTurnstile(secret, token, ip))) {
        return reply(origin, 400, { success: false, error: "captcha_failed" });
      }
    }

    const { answers, fields } = readAnswers(payload);
    if (Object.keys(fields).length > 0) return reply(origin, 400, { success: false, error: "invalid_fields", fields });

    const sentAt = new Date().toUTCString();
    try {
      await send(env, answers, sentAt);
    } catch (error) {
      console.error("[contact-form] sending failed:", error?.code ?? "", error);
      return reply(origin, 502, { success: false, error: "send_failed" });
    }
    return reply(origin, 200, { success: true });
  },
};
