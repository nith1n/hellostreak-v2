import { describe, expect, mock, test } from "bun:test";
import { answers, COMMON_ENV, json, post, SITE, stubFetch, testChecks } from "./contact-form-checks";
import worker from "./contact-form-cloudflare.js";

type Sent = { to: string[]; from: string; replyTo: string; subject: string; text: string; html: string };

const setup = (overrides: Record<string, unknown> = {}) => {
  const sent: Sent[] = [];
  const env = {
    ...COMMON_ENV,
    EMAIL: { send: mock(async (message: Sent) => void sent.push(message)) },
    CONTACT_RECIPIENT_EMAIL: "sales@example.com, info@example.com",
    CONTACT_SENDER_EMAIL: "no-reply@example.com",
    CONTACT_SITE_NAME: "Example",
    ...overrides,
  };
  return { env, sent };
};

describe("contact form Worker with Cloudflare Email Service", () => {
  const stubs = stubFetch();

  testChecks(worker, stubs, (overrides) => {
    const { env, sent } = setup(overrides);
    return { env, sent: () => sent };
  });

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
