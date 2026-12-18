import { describe, expect, mock, test } from "bun:test";

// google-email/google.js is an Apps Script file (no imports or exports): run it with Google's
// services stubbed and take its doPost and doGet.
const source = await Bun.file(new URL("../google-email/google.js", import.meta.url)).text();

type Sent = { to: string; subject: string; body: string; options: Record<string, string> };

const load = (properties: Record<string, string> = {}, sendEmail?: (...args: unknown[]) => void) => {
  const sent: Sent[] = [];
  const services = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: (name: string) => properties[name] ?? null }) },
    ContentService: {
      MimeType: { JSON: "json" },
      createTextOutput: (content: string) => ({ setMimeType: () => JSON.parse(content) }),
    },
    GmailApp: {
      sendEmail: mock(
        sendEmail ??
          ((to: string, subject: string, body: string, options: Record<string, string>) =>
            void sent.push({ to, subject, body, options })),
      ),
    },
    Logger: { log: () => {} },
  };
  const script = new Function(...Object.keys(services), `${source}\nreturn { doPost, doGet };`)(
    ...Object.values(services),
  ) as { doPost: (e: unknown) => Record<string, unknown>; doGet: () => Record<string, unknown> };
  return { ...script, sent, sendEmail: services.GmailApp.sendEmail };
};

const PROPERTIES = { SHARED_SECRET: "shared", TO_EMAILS: "sales@example.com, info@example.com", PROJECT_NAME: "Example" };
const request = (body: unknown) => ({ postData: { contents: typeof body === "string" ? body : JSON.stringify(body) } });
const message = {
  secret: "shared",
  type: "contact-form",
  name: "Ana <b>",
  email: "ana@example.com",
  phone: "+971 4 123 4567",
  message: "Hello\nthere <script>",
  sentAt: "Fri, 18 Dec 2026 10:00:00 GMT",
};

describe("contact form Google Apps Script", () => {
  test("emails TO_EMAILS with Reply-To the visitor, the HTML escaped", () => {
    const { doPost, sent } = load({ ...PROPERTIES, CC_EMAILS: "boss@example.com" });
    expect(doPost(request(message))).toEqual({ success: true });
    expect(sent).toHaveLength(1);
    const email = sent[0]!;
    expect(email.to).toBe("sales@example.com, info@example.com");
    expect(email.subject).toBe("[Example] Message from Ana <b>");
    expect(email.body).toContain("Phone: +971 4 123 4567");
    expect(email.body).toContain("Hello\nthere <script>");
    expect(email.options.replyTo).toBe("ana@example.com");
    expect(email.options.cc).toBe("boss@example.com");
    expect(email.options.name).toBe("Example");
    expect(email.options.htmlBody).toContain("Ana &lt;b&gt;");
    expect(email.options.htmlBody).toContain("there &lt;script&gt;");
    expect(email.options.htmlBody).not.toContain("<script>");
  });

  test("refuses a request without the shared secret, and sends nothing", () => {
    const { doPost, sendEmail } = load(PROPERTIES);
    expect(doPost(request({ ...message, secret: "guess" }))).toEqual({ success: false, error: "unauthorized" });
    const { secret: _, ...withoutSecret } = message;
    expect(doPost(request(withoutSecret))).toEqual({ success: false, error: "unauthorized" });
    expect(sendEmail).not.toHaveBeenCalled();
  });

  test("the recipients never come from the request; the subject stays one line", () => {
    const { doPost, sent } = load(PROPERTIES);
    doPost(request({ ...message, to: "victim@example.org", cc: "x@example.org", name: "Ana\r\nBcc: x@y.z" }));
    expect(sent[0]!.to).toBe("sales@example.com, info@example.com");
    expect(sent[0]!.options.cc).toBeUndefined();
    expect(sent[0]!.subject).toBe("[Example] Message from Ana Bcc: x@y.z");
  });

  test("answers a code for a bad request, another type, missing properties and a failed send", () => {
    expect(load(PROPERTIES).doPost(request("{nope"))).toEqual({ success: false, error: "invalid_request" });
    expect(load(PROPERTIES).doPost({})).toEqual({ success: false, error: "invalid_request" });
    expect(load(PROPERTIES).doPost(request({ ...message, type: "newsletter" }))).toEqual({
      success: false,
      error: "invalid_type",
    });
    expect(load(PROPERTIES).doPost(request({ ...message, message: " " }))).toEqual({
      success: false,
      error: "invalid_request",
    });
    expect(load({ TO_EMAILS: "a@example.com" }).doPost(request(message))).toEqual({
      success: false,
      error: "not_configured",
    });
    expect(load({ SHARED_SECRET: "shared" }).doPost(request(message))).toEqual({
      success: false,
      error: "not_configured",
    });
    const quota = load(PROPERTIES, () => {
      throw new Error("Service invoked too many times for one day: email.");
    });
    expect(quota.doPost(request(message))).toEqual({ success: false, error: "send_failed" });
  });

  test("without PROJECT_NAME the subject has no prefix; GET says it's running", () => {
    const { doPost, doGet, sent } = load({ SHARED_SECRET: "shared", TO_EMAILS: "a@example.com" });
    doPost(request({ ...message, name: "" }));
    expect(sent[0]!.subject).toBe("Message from ana@example.com");
    expect(sent[0]!.options.name).toBeUndefined();
    expect(doGet()).toEqual({ success: true, status: "running" });
  });
});
