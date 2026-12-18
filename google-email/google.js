// ============================================================================
// google.js — a Google Apps Script web app that emails the site's contact form messages from the
// Google account that deploys it (Gmail). Only the contact form Worker calls it
// (workers/contact-form-cf-worker.js with EMAIL_SERVICE=google): the page never knows its URL.
//
// Contract:
//   POST (JSON) { secret, type: "contact-form", name?, email, phone?, message, page?, locale?, sentAt? }
//   Answer (always HTTP 200, as Apps Script answers): { success: true } or { success: false, error }
//   with error a code: unauthorized, invalid_request, invalid_type, not_configured, send_failed.
//   GET answers { success: true, status: "running" }, for checking the deployment.
//
// Script Properties (Project Settings → Script Properties):
//   SHARED_SECRET  — the same value as the Worker's CONTACT_GOOGLE_SCRIPT_SECRET; a request without it is refused
//   TO_EMAILS      — where messages go; several separated by commas
//   CC_EMAILS      — optional, copied on every message
//   PROJECT_NAME   — optional, starts the subject and names the sender: "[Example] Message from Ana"
//
// Who it emails comes only from these properties, never from the request. Guide: google-email/README.md.
// ============================================================================

function property(name) {
  const value = PropertiesService.getScriptProperties().getProperty(name);
  return value ? String(value).trim() : "";
}

function answer(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

// One line, for the subject or a one-line field: no line breaks or control characters.
function oneLine(value) {
  return value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim();
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Compares every character, so the time taken doesn't tell how much of a guess was right.
function sameSecret(given, expected) {
  if (given.length !== expected.length) return false;
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= given.charCodeAt(i) ^ expected.charCodeAt(i);
  return difference === 0;
}

const ROWS = [
  ["Name", "name"],
  ["Email", "email"],
  ["Phone", "phone"],
  ["Page", "page"],
  ["Language", "locale"],
  ["Sent", "sentAt"],
];

function contactText(message) {
  return ROWS.filter(([, key]) => message[key])
    .map(([label, key]) => label + ": " + message[key])
    .concat(["", message.message])
    .join("\n");
}

function contactHtml(message, projectName) {
  const rows = ROWS.filter(([, key]) => message[key])
    .map(
      ([label, key]) =>
        '<tr><td style="padding:6px 12px 6px 0;color:#6b7280;vertical-align:top">' +
        label +
        '</td><td style="padding:6px 0">' +
        escapeHtml(message[key]) +
        "</td></tr>",
    )
    .join("");
  return (
    "<!DOCTYPE html><html><body style=\"font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#111827;line-height:1.5\">" +
    (projectName ? '<p style="margin:0 0 12px;font-weight:600">' + escapeHtml(projectName) + "</p>" : "") +
    '<table style="border-collapse:collapse;font-size:14px">' +
    rows +
    "</table>" +
    '<div style="margin-top:16px;padding:12px 16px;background:#f9fafb;border-left:4px solid #6366f1;white-space:pre-wrap">' +
    escapeHtml(message.message) +
    "</div></body></html>"
  );
}

function doGet() {
  return answer({ success: true, status: "running" });
}

function doPost(e) {
  let request;
  try {
    request = JSON.parse((e && e.postData && e.postData.contents) || "");
  } catch (error) {
    request = null;
  }
  if (!request || typeof request !== "object" || Array.isArray(request)) {
    return answer({ success: false, error: "invalid_request" });
  }

  const secret = property("SHARED_SECRET");
  const to = property("TO_EMAILS");
  if (!secret || !to) {
    Logger.log("Not configured: set the SHARED_SECRET and TO_EMAILS script properties");
    return answer({ success: false, error: "not_configured" });
  }
  if (!sameSecret(text(request.secret), secret)) return answer({ success: false, error: "unauthorized" });
  if (request.type !== "contact-form") return answer({ success: false, error: "invalid_type" });

  // The Worker has checked the answers already; these keep the email well formed whatever comes.
  const message = {
    name: oneLine(text(request.name)),
    email: oneLine(text(request.email)),
    phone: oneLine(text(request.phone)),
    page: oneLine(text(request.page)),
    locale: oneLine(text(request.locale)),
    sentAt: oneLine(text(request.sentAt)),
    message: text(request.message),
  };
  if (!message.email || !message.message) return answer({ success: false, error: "invalid_request" });

  const projectName = oneLine(property("PROJECT_NAME"));
  const subject = (projectName ? "[" + projectName + "] " : "") + "Message from " + (message.name || message.email);
  try {
    const options = { htmlBody: contactHtml(message, projectName), replyTo: message.email };
    const cc = property("CC_EMAILS");
    if (cc) options.cc = cc;
    if (projectName) options.name = projectName;
    GmailApp.sendEmail(to, subject.slice(0, 200), contactText(message), options);
  } catch (error) {
    Logger.log("Sending failed: " + error);
    return answer({ success: false, error: "send_failed" });
  }
  return answer({ success: true });
}
