/**
 * Shared Resend helpers. Email features switch on when these are set on the
 * Convex deployment:
 *   RESEND_API_KEY        Resend API key
 *   ENQUIRY_FROM_EMAIL    Sender, e.g. "The Gathering & Co. <hello@thegatheringandco.online>"
 *                         (the domain must be verified in Resend)
 *   SITE_URL              Public site address, used for links in emails
 */

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.ENQUIRY_FROM_EMAIL);
}

export function siteUrl() {
  return (process.env.SITE_URL ?? "").replace(/\/+$/, "");
}

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Plain text with blank-line paragraphs, **bold** and [links](https://…) to email HTML. */
export function textToHtml(value: string) {
  return value
    .split(/\n\s*\n/)
    .map((paragraph) => {
      let html = escapeHtml(paragraph.trim()).replace(/\n/g, "<br>");
      html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
      html = html.replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" style="color:#1f3954">$1</a>');
      return `<p style="margin:0 0 16px">${html}</p>`;
    })
    .join("");
}

/** Absolute URL of the PNG logo used in email headers (emails cannot show SVG). */
export function emailLogoUrl() {
  const base = (process.env.SITE_URL || "https://thegatheringandco.online").replace(/\/$/, "");
  return `${base}/brand/email-logo.png`;
}

export function emailLayout(body: string, footer = "") {
  return `<!doctype html><html><body style="margin:0;background:#f4f6f8;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#1b2430">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="100%" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden" cellspacing="0" cellpadding="0">
<tr><td style="background:#1f3954;padding:18px 28px"><img src="${emailLogoUrl()}" width="160" alt="The Gathering &amp; Co." style="display:block;width:160px;height:auto;border:0;color:#ffffff;font-size:18px;font-weight:bold"></td></tr>
<tr><td style="padding:28px;font-size:15px;line-height:1.6">${body}</td></tr>
${footer ? `<tr><td style="padding:16px 28px 24px;font-size:12px;line-height:1.5;color:#5b6675;border-top:1px solid #e3e8ee">${footer}</td></tr>` : ""}
</table></td></tr></table></body></html>`;
}

export type OutgoingEmail = {
  to: string[];
  subject: string;
  html: string;
  replyTo?: string;
  headers?: Record<string, string>;
  /** Labels Resend repeats in delivery webhooks, so replies can be matched to a newsletter. */
  tags?: { name: string; value: string }[];
};

export async function sendEmail(email: OutgoingEmail) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.ENQUIRY_FROM_EMAIL;
  if (!apiKey || !from) return { sent: false as const, reason: "Email sending is not set up." };
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: email.to, subject: email.subject, html: email.html, reply_to: email.replyTo, headers: email.headers, tags: email.tags }),
  });
  if (!response.ok) return { sent: false as const, reason: `Resend returned ${response.status}: ${(await response.text()).slice(0, 300)}` };
  return { sent: true as const };
}

/** Sends up to 100 emails in one Resend request. */
export async function sendBatch(emails: OutgoingEmail[]) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.ENQUIRY_FROM_EMAIL;
  if (!apiKey || !from) return { sent: 0, failed: emails.length, reason: "Email sending is not set up." };
  const response = await fetch("https://api.resend.com/emails/batch", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(emails.map((email) => ({ from, to: email.to, subject: email.subject, html: email.html, reply_to: email.replyTo, headers: email.headers, tags: email.tags }))),
  });
  if (!response.ok) return { sent: 0, failed: emails.length, reason: `Resend returned ${response.status}: ${(await response.text()).slice(0, 300)}` };
  return { sent: emails.length, failed: 0, reason: "" };
}
