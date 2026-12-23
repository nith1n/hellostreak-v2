import { describe, expect, test } from "bun:test";
import { answers, COMMON_ENV, json, post, stubFetch, testChecks } from "./contact-form-checks";
import worker from "./contact-form-google.js";

const SCRIPT = "https://script.google.com/macros/s/abc/exec";

const setup = (overrides: Record<string, unknown> = {}) => ({
  ...COMMON_ENV,
  CONTACT_GOOGLE_SCRIPT_URL: SCRIPT,
  CONTACT_GOOGLE_SCRIPT_SECRET: "shared",
  ...overrides,
});

describe("contact form Worker with Google Apps Script", () => {
  const stubs = stubFetch();
  const { service } = stubs;

  testChecks(worker, stubs, (overrides) => {
    const before = service.mock.calls.length;
    return { env: setup(overrides), sent: () => service.mock.calls.slice(before) };
  });

  test("sends the checked answers and the shared secret to the script, following its redirect", async () => {
    const env = setup();
    expect(await json(await worker.fetch(post({ ...answers, to: "victim@example.org" }), env))).toEqual({
      status: 200,
      body: { success: true },
    });
    const [[url, init]] = service.mock.calls as [[string, RequestInit]];
    expect(url).toBe(SCRIPT);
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
    const env = setup();
    for (const scriptAnswer of [
      () => Response.json({ success: false, error: "send_failed" }),
      () => new Response("<!DOCTYPE html><title>Error</title>", { headers: { "Content-Type": "text/html" } }),
      () => new Response("", { status: 500 }),
      () => {
        throw new Error("timed out");
      },
    ]) {
      service.mockImplementation(async () => scriptAnswer());
      expect(await json(await worker.fetch(post(answers), env))).toEqual({
        status: 502,
        body: { success: false, error: "send_failed" },
      });
    }
  });

  test("needs the script's https URL and the shared secret", async () => {
    for (const overrides of [
      { CONTACT_GOOGLE_SCRIPT_URL: undefined },
      { CONTACT_GOOGLE_SCRIPT_URL: "http://script.google.com/macros/s/abc/exec" },
      { CONTACT_GOOGLE_SCRIPT_SECRET: " " },
    ]) {
      const env = setup(overrides);
      expect(await json(await worker.fetch(post(answers), env))).toEqual({
        status: 500,
        body: { success: false, error: "not_configured" },
      });
    }
    expect(service).not.toHaveBeenCalled();
  });
});
