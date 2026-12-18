/**
 * Email delivery log and a test email button, so the team can check that
 * messages really leave the site and reach the inbox.
 */
import { v } from "convex/values";
import { internalAction, internalMutation, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { adminIdentity, EMAIL_PATTERN, logActivity } from "./lib";
import { emailConfigured, emailLayout, sendEmail, siteUrl, textToHtml } from "./email";

export const log = internalMutation({
  args: {
    to: v.string(),
    subject: v.string(),
    kind: v.string(),
    status: v.union(v.literal("sent"), v.literal("failed")),
    error: v.optional(v.string()),
  },
  handler: async (ctx, entry) => {
    await ctx.db.insert("emailLog", {
      to: entry.to,
      subject: entry.subject.slice(0, 200),
      kind: entry.kind.slice(0, 80),
      status: entry.status,
      error: entry.error?.slice(0, 300),
      createdAt: Date.now(),
    });
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const rows = await ctx.db.query("emailLog").withIndex("by_created_at").order("desc").take(200);
    return {
      configured: emailConfigured(),
      sender: process.env.ENQUIRY_FROM_EMAIL ?? null,
      siteUrl: siteUrl() || null,
      rows,
    };
  },
});

/** Sends a test email to the address given (or the signed-in owner) and logs the result. */
export const sendTest = mutation({
  args: { to: v.string() },
  handler: async (ctx, { to }) => {
    const identity = await adminIdentity(ctx, "Owner");
    if (!emailConfigured()) throw new Error("Email sending isn't set up yet. Add a Resend key and sender address on Convex first.");
    const address = to.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(address)) throw new Error("Enter a valid email address for the test.");
    await ctx.scheduler.runAfter(0, internal.emailLog.deliverTest, { to: address, by: identity.email });
    await logActivity(ctx, identity.email, "Sent a test email", "Settings", "Email delivery", address);
  },
});

export const deliverTest = internalAction({
  args: { to: v.string(), by: v.string() },
  handler: async (ctx, { to, by }) => {
    const subject = "Test email from The Gathering & Co. website";
    const body = `This is a test email from the website CMS, sent by ${by}. If you can read this, email sending works.`;
    const result = await sendEmail({
      to: [to],
      subject,
      html: emailLayout(`<h1 style="font-size:22px;margin:0 0 12px">Email sending works</h1>${textToHtml(body)}`),
    });
    await ctx.runMutation(internal.emailLog.log, {
      to,
      subject,
      kind: "Test email",
      status: result.sent ? "sent" : "failed",
      error: result.sent ? undefined : result.reason,
    });
  },
});
