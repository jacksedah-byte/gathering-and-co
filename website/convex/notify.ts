import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { DEFAULT_CONTACT_EMAIL, DEFAULT_PARTNERSHIPS_EMAIL } from "./siteDefaults";
import { emailLayout, sendEmail, textToHtml } from "./email";
import { internal } from "./_generated/api";

/**
 * Optional email alert for new website enquiries, sent through Resend.
 *
 * Set these on the Convex deployment to turn it on:
 *   npx convex env set RESEND_API_KEY re_...
 *   npx convex env set ENQUIRY_FROM_EMAIL "The Gathering & Co. <hello@thegatheringandco.online>"
 *
 * Alerts go to hello@ (project and collaborator enquiries) and partnerships@
 * (partnership enquiries). Override with ENQUIRY_NOTIFY_EMAIL and
 * PARTNERSHIPS_NOTIFY_EMAIL (comma-separate several).
 *
 * ENQUIRY_FROM_EMAIL must use a domain verified in Resend. When any value is
 * missing the alert is skipped and the enquiry is still saved in the CMS inbox.
 */

const KIND_LABEL: Record<string, string> = {
  project: "Project enquiry",
  partnership: "Partnership enquiry",
  collaborator: "Collaborator enquiry",
  application: "Application",
  complaint: "Complaint",
  privacy: "Personal data request",
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export const newEnquiry = internalAction({
  args: {
    kind: v.string(),
    name: v.string(),
    email: v.string(),
    organisation: v.optional(v.string()),
    phone: v.optional(v.string()),
    type: v.optional(v.string()),
    message: v.string(),
    files: v.optional(v.number()),
    /** True when the form has its own auto-reply, so the general acknowledgement is skipped. */
    acknowledged: v.optional(v.boolean()),
  },
  handler: async (ctx, enquiry) => {
    // A short acknowledgement to the person who wrote, worded in Page sections.
    const reply = await ctx.runQuery(internal.content.emailWording, { slug: enquiry.kind === "application" ? "email-application-reply" : "email-enquiry-reply" });
    if (!enquiry.acknowledged && !reply.hidden && reply.body.trim()) {
      const firstName = enquiry.name.split(/\s+/)[0] ?? enquiry.name;
      const body = reply.body.replace(/\{name\}/g, firstName).replace(/\{role\}/g, enquiry.type ?? "this opportunity");
      const subject = reply.heading || "Thank you for getting in touch";
      const result = await sendEmail({
        to: [enquiry.email],
        subject,
        html: emailLayout(`${reply.heading ? `<h1 style="font-size:22px;margin:0 0 12px">${escapeHtml(reply.heading)}</h1>` : ""}${textToHtml(body)}`),
        replyTo: enquiry.kind === "partnership" ? DEFAULT_PARTNERSHIPS_EMAIL : DEFAULT_CONTACT_EMAIL,
      });
      if (!result.sent) console.error("Enquiry acknowledgement failed.", result.reason);
      await ctx.runMutation(internal.emailLog.log, { to: enquiry.email, subject, kind: "Enquiry acknowledgement", status: result.sent ? "sent" : "failed", error: result.sent ? undefined : result.reason });
    }

    const apiKey = process.env.RESEND_API_KEY;
    // Partnership enquiries go to the partnerships inbox; everything else to the general inbox.
    // ENQUIRY_NOTIFY_EMAIL / PARTNERSHIPS_NOTIFY_EMAIL on Convex override these.
    const list = enquiry.kind === "partnership"
      ? process.env.PARTNERSHIPS_NOTIFY_EMAIL || DEFAULT_PARTNERSHIPS_EMAIL
      : process.env.ENQUIRY_NOTIFY_EMAIL || DEFAULT_CONTACT_EMAIL;
    const to = list
      .split(",")
      .map((address) => address.trim())
      .filter(Boolean);
    const from = process.env.ENQUIRY_FROM_EMAIL;
    if (!apiKey || !to.length || !from) return { sent: false, reason: "not configured" };

    const label = KIND_LABEL[enquiry.kind] ?? "Website enquiry";
    const rows: [string, string | undefined][] = [
      ["Name", enquiry.name],
      ["Email", enquiry.email],
      ["Organisation", enquiry.organisation],
      ["Phone", enquiry.phone],
      [enquiry.kind === "application" ? "Applying for" : "Type", enquiry.type],
    ];
    const details = rows
      .filter(([, value]) => value)
      .map(
        ([key, value]) =>
          `<tr><td style="padding:4px 12px 4px 0;color:#666">${key}</td><td style="padding:4px 0">${escapeHtml(value!)}</td></tr>`,
      )
      .join("");
    const html = emailLayout(`<div>
<p style="color:#1f3954;letter-spacing:2px;font-size:12px;margin:0 0 8px">NEW ${label.toUpperCase()}</p>
<table>${details}</table>
<p style="white-space:pre-wrap;border-left:3px solid #33cc7a;padding-left:12px">${escapeHtml(enquiry.message)}</p>
${enquiry.files ? `<p style="color:#1f3954;font-size:14px"><strong>${enquiry.files} ${enquiry.files === 1 ? "file" : "files"} attached.</strong> Open the enquiry in the CMS to download ${enquiry.files === 1 ? "it" : "them"}.</p>` : ""}
<p style="color:#666;font-size:13px">Reply to this email to respond directly. The full ${enquiry.kind === "application" ? "application is in the CMS under Applications" : "enquiry is in the CMS under Enquiries"}.</p>
</div>`);

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to,
        reply_to: enquiry.email,
        subject: enquiry.kind === "application" ? `Application from ${enquiry.name}: ${enquiry.type ?? "opportunity"}` : `${label} from ${enquiry.name}${enquiry.organisation ? ` (${enquiry.organisation})` : ""}`,
        html,
      }),
    });
    if (!response.ok) {
      console.error("Enquiry alert email failed.", response.status, await response.text());
      await ctx.runMutation(internal.emailLog.log, { to: to.join(", "), subject: `${label} from ${enquiry.name}`, kind: "Team alert", status: "failed", error: `resend ${response.status}` });
      return { sent: false, reason: `resend ${response.status}` };
    }
    await ctx.runMutation(internal.emailLog.log, { to: to.join(", "), subject: `${label} from ${enquiry.name}`, kind: "Team alert", status: "sent" });
    return { sent: true };
  },
});

/** The reply set on a form in the CMS, sent to the person who wrote. */
export const formAutoReply = internalAction({
  args: { to: v.string(), name: v.string(), subject: v.string(), body: v.string(), kind: v.string() },
  handler: async (ctx, { to, name, subject, body, kind }) => {
    const firstName = name.split(/\s+/)[0] ?? name;
    const text = body.replace(/\{name\}/g, firstName);
    const result = await sendEmail({
      to: [to],
      subject,
      html: emailLayout(textToHtml(text)),
      replyTo: kind === "partnership" ? DEFAULT_PARTNERSHIPS_EMAIL : DEFAULT_CONTACT_EMAIL,
    });
    await ctx.runMutation(internal.emailLog.log, { to, subject, kind: "Form auto-reply", status: result.sent ? "sent" : "failed", error: result.sent ? undefined : result.reason });
  },
});
