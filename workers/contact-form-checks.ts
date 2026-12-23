// The tests every contact form Worker passes: the checks before sending are the same whichever
// service sends the email, but each Worker is one file with its own copy of them. A change to them
// goes in every Worker. Each Worker's own test file runs these with testChecks.
import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from "bun:test";

export interface Worker {
  fetch: (request: Request, env: Record<string, unknown>) => Promise<Response>;
}

export const SITE = "https://www.example.com";
const TURNSTILE_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
let ipCount = 0;

/** The env values every Worker has. */
export const COMMON_ENV = {
  CF_TURNSTILE_SECRET_KEY: "secret",
  ALLOWED_ORIGINS: `${SITE},http://localhost:3690`,
};

export const post = (body: unknown, { origin = SITE, ip = `10.0.0.${++ipCount}`, type = "application/json" } = {}) =>
  new Request("https://contact.example.com/", {
    method: "POST",
    headers: { "Content-Type": type, ...(origin ? { Origin: origin } : {}), "CF-Connecting-IP": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

export const answers = {
  name: "Ana <b>",
  email: "Ana@Example.com",
  phone: "+971 4 123 4567",
  message: "Hello\r\nthere <script>",
  "cf-turnstile-response": "token",
};

export const json = async (response: Response) => ({ status: response.status, body: await response.json() });

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

/** Stubs fetch and console.error around each test: turnstile answers Turnstile's check, service every other URL. */
export const stubFetch = () => {
  const turnstile = mock<Fetch>();
  const service = mock<Fetch>();
  let restore = () => {};
  beforeEach(() => {
    turnstile.mockReset().mockImplementation(async () => Response.json({ success: true }));
    service.mockReset().mockImplementation(async () => Response.json({ success: true }));
    const fetch = spyOn(globalThis, "fetch").mockImplementation(((url: string, init?: RequestInit) =>
      String(url) === TURNSTILE_URL ? turnstile(url, init) : service(url, init)) as never);
    const error = spyOn(console, "error").mockImplementation(() => {});
    restore = () => {
      fetch.mockRestore();
      error.mockRestore();
    };
  });
  afterEach(() => restore());
  return { turnstile, service };
};

/**
 * The checks before sending. setup gives a Worker's env with everything set (and the overrides), and
 * the messages its service was given.
 */
export const testChecks = (
  worker: Worker,
  { turnstile }: ReturnType<typeof stubFetch>,
  setup: (overrides?: Record<string, unknown>) => { env: Record<string, unknown>; sent: () => unknown[] },
) =>
  describe("checks before sending", () => {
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
      turnstile.mockImplementation(async () => Response.json({ success: false }));
      expect(await json(await worker.fetch(post(answers), env))).toEqual({
        status: 400,
        body: { success: false, error: "captcha_failed" },
      });
      const { "cf-turnstile-response": _, ...withoutToken } = answers;
      expect((await worker.fetch(post(withoutToken), env)).status).toBe(400);
      turnstile.mockImplementation(async () => {
        throw new Error("offline");
      });
      expect((await worker.fetch(post(answers), env)).status).toBe(400);
      expect(sent()).toHaveLength(0);
    });

    test("reads the token as turnstileToken too", async () => {
      const { env, sent } = setup();
      const { "cf-turnstile-response": _, ...rest } = answers;
      expect((await worker.fetch(post({ ...rest, turnstileToken: "token" }), env)).status).toBe(200);
      expect(sent()).toHaveLength(1);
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
      expect(missing.sent()).toHaveLength(0);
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
      expect(sent()).toHaveLength(0);
    });

    test("a filled-in honeypot is told it was sent, and nothing is", async () => {
      const { env, sent } = setup();
      for (const field of ["website", "company_website"]) {
        expect(await json(await worker.fetch(post({ ...answers, [field]: "spam.example" }), env))).toEqual({
          status: 200,
          body: { success: true },
        });
      }
      expect(sent()).toHaveLength(0);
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
      expect(sent()).toHaveLength(1);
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

    test("more than 5 messages in 10 minutes from one IP are refused", async () => {
      const { env, sent } = setup();
      const statuses = [];
      for (let i = 0; i < 6; i++) statuses.push((await worker.fetch(post(answers, { ip: "198.51.100.7" }), env)).status);
      expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
      expect(sent()).toHaveLength(5);
    });
  });
