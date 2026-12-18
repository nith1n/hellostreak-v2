import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from "bun:test";
// @ts-expect-error: a plain JavaScript Worker, deployed as it is
import worker from "./contact-form-cf-worker.js";

const SITE = "https://www.example.com";
let ipCount = 0;

type Sent = { to: string[]; from: string; replyTo: string; subject: string; text: string; html: string };

const setup = (overrides: Record<string, unknown> = {}) => {
  const sent: Sent[] = [];
  const env = {
    EMAIL: { send: mock(async (message: Sent) => void sent.push(message)) },
    CF_TURNSTILE_SECRET_KEY: "secret",
    CONTACT_RECIPIENT_EMAIL: "sales@example.com, info@example.com",
    CONTACT_SENDER_EMAIL: "no-reply@example.com",
    CONTACT_SITE_NAME: "Example",
    ALLOWED_ORIGINS: `${SITE},http://localhost:3690`,
    ...overrides,
  };
  return { env, sent };
};

const post = (body: unknown, { origin = SITE, ip = `10.0.0.${++ipCount}`, type = "application/json" } = {}) =>
  new Request("https://contact.example.com/", {
    method: "POST",
    headers: { "Content-Type": type, ...(origin ? { Origin: origin } : {}), "CF-Connecting-IP": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const answers = {
  name: "Ana <b>",
  email: "Ana@Example.com",
  phone: "+971 4 123 4567",
  message: "Hello\r\nthere <script>",
  "cf-turnstile-response": "token",
};

let turnstile: ReturnType<typeof spyOn<typeof globalThis, "fetch">>;
let error: ReturnType<typeof spyOn<Console, "error">>;
beforeEach(() => {
  turnstile = spyOn(globalThis, "fetch").mockImplementation((async () => Response.json({ success: true })) as never);
  error = spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  turnstile.mockRestore();
  error.mockRestore();
});

const json = async (response: Response) => ({ status: response.status, body: await response.json() });

describe("contact form worker", () => {
  test("emails the answers to the recipients, from the sender, with Reply-To the visitor", async () => {
    const { env, sent } = setup();
    const response = await worker.fetch(post(answers), env);
    expect(await json(response)).toEqual({ status: 200, body: { success: true } });
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe(SITE);
    expect(sent).toHaveLength(1);
    const email = sent[0]!;
    expect(email.to).toEqual(["sales@example.com", "info@example.com"]);
    expect(email.from).toBe("no-reply@example.com");
    expect(email.replyTo).toBe("ana@example.com");
    expect(email.subject).toBe("[Example] Message from Ana <b>");
    expect(email.text).toContain("Phone: +971 4 123 4567");
    expect(email.text).toContain("Hello\nthere <script>");
    expect(email.html).toContain("Ana &lt;b&gt;");
    expect(email.html).toContain("there &lt;script&gt;");
    expect(email.html).not.toContain("<script>");
  });

  test("checks the Turnstile token with the secret key and the visitor's IP", async () => {
    const { env } = setup();
    await worker.fetch(post(answers, { ip: "203.0.113.9" }), env);
    const [url, init] = turnstile.mock.calls[0]!;
    expect(String(url)).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    expect(Object.fromEntries(init?.body as URLSearchParams)).toEqual({
      secret: "secret",
      response: "token",
      remoteip: "203.0.113.9",
    });
  });

  test("a failed, missing or unreachable Turnstile check sends nothing", async () => {
    const { env, sent } = setup();
    turnstile.mockImplementation((async () => Response.json({ success: false })) as never);
    expect(await json(await worker.fetch(post(answers), env))).toEqual({
      status: 400,
      body: { success: false, error: "captcha_failed" },
    });
    const { "cf-turnstile-response": _, ...withoutToken } = answers;
    expect((await worker.fetch(post(withoutToken), env)).status).toBe(400);
    turnstile.mockImplementation((async () => {
      throw new Error("offline");
    }) as never);
    expect((await worker.fetch(post(answers), env)).status).toBe(400);
    expect(sent).toHaveLength(0);
  });

  test("reads the token as turnstileToken too", async () => {
    const { env, sent } = setup();
    const { "cf-turnstile-response": _, ...rest } = answers;
    expect((await worker.fetch(post({ ...rest, turnstileToken: "token" }), env)).status).toBe(200);
    expect(sent).toHaveLength(1);
  });

  test("TURNSTILE=off sends without the check; a missing secret without it is an error", async () => {
    const off = setup({ CF_TURNSTILE_SECRET_KEY: undefined, TURNSTILE: "off" });
    expect((await worker.fetch(post({ email: "a@example.com", message: "Hi" }), off.env)).status).toBe(200);
    expect(turnstile).not.toHaveBeenCalled();
    const missing = setup({ CF_TURNSTILE_SECRET_KEY: undefined });
    expect(await json(await worker.fetch(post(answers), missing.env))).toEqual({
      status: 500,
      body: { success: false, error: "not_configured" },
    });
    expect(missing.sent).toHaveLength(0);
  });

  test("names each invalid field, with a code, not a sentence", async () => {
    const { env, sent } = setup();
    const response = await worker.fetch(
      post({
        name: "x".repeat(101),
        email: "not-an-email",
        phone: "call me",
        message: " ",
        "cf-turnstile-response": "token",
      }),
      env,
    );
    expect(await json(response)).toEqual({
      status: 400,
      body: {
        success: false,
        error: "invalid_fields",
        fields: { name: "too_long", email: "invalid", phone: "invalid", message: "required" },
      },
    });
    expect(sent).toHaveLength(0);
  });

  test("a filled-in honeypot is told it was sent, and nothing is", async () => {
    const { env, sent } = setup();
    for (const field of ["website", "company_website"]) {
      expect(await json(await worker.fetch(post({ ...answers, [field]: "spam.example" }), env))).toEqual({
        status: 200,
        body: { success: true },
      });
    }
    expect(sent).toHaveLength(0);
    expect(turnstile).not.toHaveBeenCalled();
  });

  test("only the allowed origins: a preflight and a POST from elsewhere are refused", async () => {
    const { env, sent } = setup();
    const preflight = await worker.fetch(
      new Request("https://contact.example.com/", { method: "OPTIONS", headers: { Origin: SITE } }),
      env,
    );
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("Access-Control-Allow-Origin")).toBe(SITE);
    const other = await worker.fetch(
      new Request("https://contact.example.com/", { method: "OPTIONS", headers: { Origin: "https://evil.example" } }),
      env,
    );
    expect(other.status).toBe(403);
    expect(other.headers.get("Access-Control-Allow-Origin")).toBeNull();
    expect((await worker.fetch(post(answers, { origin: "https://www.example.com.evil.example" }), env)).status).toBe(
      403,
    );
    expect((await worker.fetch(post(answers, { origin: "" }), env)).status).toBe(403);
    expect((await worker.fetch(post(answers, { origin: "http://localhost:3690" }), env)).status).toBe(200);
    expect(sent).toHaveLength(1);
  });

  test("refuses other methods, other content types, bad JSON and large bodies", async () => {
    const { env } = setup();
    const get = await worker.fetch(new Request("https://contact.example.com/", { headers: { Origin: SITE } }), env);
    expect(get.status).toBe(405);
    expect((await worker.fetch(post(answers, { type: "text/plain" }), env)).status).toBe(415);
    expect(await json(await worker.fetch(post("{nope"), env))).toEqual({
      status: 400,
      body: { success: false, error: "invalid_json" },
    });
    expect((await worker.fetch(post("[1]"), env)).status).toBe(400);
    expect((await worker.fetch(post({ ...answers, message: "x".repeat(40000) }), env)).status).toBe(413);
  });

  test("the recipients and subject come from env, never from the request", async () => {
    const { env, sent } = setup();
    await worker.fetch(
      post({ ...answers, to: "victim@example.org", from: "ceo@example.com", subject: "Hi", name: "Ana\r\nBcc: x@y.z" }),
      env,
    );
    expect(sent[0]!.to).toEqual(["sales@example.com", "info@example.com"]);
    expect(sent[0]!.from).toBe("no-reply@example.com");
    expect(sent[0]!.subject).toBe("[Example] Message from Ana Bcc: x@y.z");
  });

  test("more than 5 messages in 10 minutes from one IP are refused", async () => {
    const { env, sent } = setup();
    const statuses = [];
    for (let i = 0; i < 6; i++) statuses.push((await worker.fetch(post(answers, { ip: "198.51.100.7" }), env)).status);
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
    expect(sent).toHaveLength(5);
  });

  test("a sending error is a 502, and needs every env value", async () => {
    const failing = setup();
    failing.env.EMAIL.send.mockImplementation(async () => {
      throw Object.assign(new Error("nope"), { code: "E_SENDER_NOT_VERIFIED" });
    });
    expect(await json(await worker.fetch(post(answers), failing.env))).toEqual({
      status: 502,
      body: { success: false, error: "send_failed" },
    });
    for (const missing of ["CONTACT_RECIPIENT_EMAIL", "CONTACT_SENDER_EMAIL", "EMAIL"]) {
      const { env } = setup({ [missing]: undefined });
      expect((await worker.fetch(post(answers), env)).status).toBe(500);
    }
  });
});

describe("contact form worker with EMAIL_SERVICE=google", () => {
  const SCRIPT = "https://script.google.com/macros/s/abc/exec";
  const google = (overrides: Record<string, unknown> = {}) =>
    setup({
      EMAIL_SERVICE: "google",
      EMAIL: undefined,
      CONTACT_RECIPIENT_EMAIL: undefined,
      CONTACT_SENDER_EMAIL: undefined,
      CONTACT_GOOGLE_SCRIPT_URL: SCRIPT,
      CONTACT_GOOGLE_SCRIPT_SECRET: "shared",
      ...overrides,
    });
  // Turnstile answers as before; the script answers with scriptAnswer.
  const scriptAnswers = (scriptAnswer: () => Response | Promise<Response>) =>
    turnstile.mockImplementation((async (url: string) =>
      String(url).startsWith(SCRIPT) ? scriptAnswer() : Response.json({ success: true })) as never);
  const scriptCalls = () => turnstile.mock.calls.filter(([url]) => String(url) === SCRIPT);

  test("sends the checked answers and the shared secret to the script, following its redirect", async () => {
    const { env } = google();
    scriptAnswers(() => Response.json({ success: true }));
    expect(await json(await worker.fetch(post({ ...answers, to: "victim@example.org" }), env))).toEqual({
      status: 200,
      body: { success: true },
    });
    const [[, init]] = scriptCalls() as [[string, RequestInit]];
    expect(init.method).toBe("POST");
    expect(init.redirect).toBe("follow");
    const body = JSON.parse(String(init.body));
    expect(body).toMatchObject({
      secret: "shared",
      type: "contact-form",
      name: "Ana <b>",
      email: "ana@example.com",
      phone: "+971 4 123 4567",
      message: "Hello\nthere <script>",
    });
    expect(typeof body.sentAt).toBe("string");
    expect(body.to).toBeUndefined();
    expect(body["cf-turnstile-response"]).toBeUndefined();
  });

  test("Apps Script's 200 with success false, an HTML error page or no answer is a 502", async () => {
    const { env } = google();
    for (const scriptAnswer of [
      () => Response.json({ success: false, error: "send_failed" }),
      () => new Response("<!DOCTYPE html><title>Error</title>", { headers: { "Content-Type": "text/html" } }),
      () => new Response("", { status: 500 }),
      () => {
        throw new Error("timed out");
      },
    ]) {
      scriptAnswers(scriptAnswer);
      expect(await json(await worker.fetch(post(answers), env))).toEqual({
        status: 502,
        body: { success: false, error: "send_failed" },
      });
    }
  });

  test("needs the script's https URL and the shared secret, not Cloudflare's values", async () => {
    for (const overrides of [
      { CONTACT_GOOGLE_SCRIPT_URL: undefined },
      { CONTACT_GOOGLE_SCRIPT_URL: "http://script.google.com/macros/s/abc/exec" },
      { CONTACT_GOOGLE_SCRIPT_SECRET: " " },
      { EMAIL_SERVICE: "gmail" },
    ]) {
      const { env } = google(overrides);
      expect(await json(await worker.fetch(post(answers), env))).toEqual({
        status: 500,
        body: { success: false, error: "not_configured" },
      });
    }
    expect(scriptCalls()).toHaveLength(0);
  });

  test("the checks before sending are the same: a failed Turnstile check never reaches the script", async () => {
    const { env } = google();
    turnstile.mockImplementation((async () => Response.json({ success: false })) as never);
    expect((await worker.fetch(post(answers), env)).status).toBe(400);
    expect((await worker.fetch(post({ ...answers, website: "spam" }), env)).status).toBe(200);
    expect(scriptCalls()).toHaveLength(0);
  });
});
