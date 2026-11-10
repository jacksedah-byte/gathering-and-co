import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { DEFAULT_CONTACT_EMAIL, DEFAULT_PARTNERSHIPS_EMAIL } from "./siteDefaults";

/**
 * Optional email alert for new website enquiries, sent through Resend.
 *
 * Set these on the Convex deployment to turn it on:
 *   npx convex env set RESEND_API_KEY re_...
 *   npx convex env set ENQUIRY_FROM_EMAIL "The Gathering & Co. <info@thegatheringandco.online>"
 *
 * Alerts go to info@ (project and collaborator enquiries) and partnerships@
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
  },
  handler: async (_ctx, enquiry) => {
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
      ["Type", enquiry.type],
    ];
    const details = rows
      .filter(([, value]) => value)
      .map(
        ([key, value]) =>
          `<tr><td style="padding:4px 12px 4px 0;color:#666">${key}</td><td style="padding:4px 0">${escapeHtml(value!)}</td></tr>`,
      )
      .join("");
    const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#111">
<p style="color:#1f3954;letter-spacing:2px;font-size:12px;margin:0 0 8px">NEW ${label.toUpperCase()}</p>
<table>${details}</table>
<p style="white-space:pre-wrap;border-left:3px solid #33cc7a;padding-left:12px">${escapeHtml(enquiry.message)}</p>
<p style="color:#666;font-size:13px">Reply to this email to respond directly. The full enquiry is in the CMS under Enquiries.</p>
</div>`;

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to,
        reply_to: enquiry.email,
        subject: `${label} from ${enquiry.name}${enquiry.organisation ? ` (${enquiry.organisation})` : ""}`,
        html,
      }),
    });
    if (!response.ok) {
      console.error("Enquiry alert email failed.", response.status, await response.text());
      return { sent: false, reason: `resend ${response.status}` };
    }
    return { sent: true };
  },
});
