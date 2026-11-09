import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { adminIdentity, cleanText, EMAIL_PATTERN, getCmsSettings, logActivity, randomToken } from "./lib";
import { emailConfigured, emailLayout, escapeHtml, sendBatch, sendEmail, siteUrl, textToHtml } from "./email";

const BATCH_SIZE = 90;

export const status = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const subscribers = await ctx.db.query("subscribers").collect();
    return {
      emailConfigured: emailConfigured(),
      siteUrlConfigured: Boolean(siteUrl()),
      subscribed: subscribers.filter((row) => row.status === "Subscribed").length,
    };
  },
});

export const listCampaigns = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    return await ctx.db.query("campaigns").withIndex("by_updated_at").order("desc").take(100);
  },
});

export const saveCampaign = mutation({
  args: { id: v.optional(v.id("campaigns")), subject: v.string(), preheader: v.optional(v.string()), body: v.string() },
  handler: async (ctx, { id, subject, preheader, body }) => {
    const identity = await adminIdentity(ctx, "Editor", "newsletter");
    const value = {
      subject: cleanText(subject, 160),
      preheader: cleanText(preheader, 160) || undefined,
      body: cleanText(body, 30000),
      updatedAt: Date.now(),
      updatedBy: identity.email,
    };
    if (!value.subject) throw new Error("Add a subject line.");
    if (id) {
      const existing = await ctx.db.get(id);
      if (!existing) throw new Error("This newsletter no longer exists.");
      if (existing.status !== "Draft" && existing.status !== "Failed") throw new Error("A sent newsletter can't be edited. Duplicate it instead.");
      await ctx.db.patch(id, value);
      return id;
    }
    return await ctx.db.insert("campaigns", { ...value, status: "Draft", createdAt: Date.now() });
  },
});

export const duplicateCampaign = mutation({
  args: { id: v.id("campaigns") },
  handler: async (ctx, { id }) => {
    const identity = await adminIdentity(ctx, "Editor", "newsletter");
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("This newsletter no longer exists.");
    const now = Date.now();
    return await ctx.db.insert("campaigns", {
      subject: `${existing.subject} (copy)`.slice(0, 160),
      preheader: existing.preheader,
      body: existing.body,
      status: "Draft",
      createdAt: now,
      updatedAt: now,
      updatedBy: identity.email,
    });
  },
});

export const deleteCampaign = mutation({
  args: { id: v.id("campaigns") },
  handler: async (ctx, { id }) => {
    await adminIdentity(ctx, "Editor", "newsletter");
    const existing = await ctx.db.get(id);
    if (!existing) return;
    if (existing.status === "Sending") throw new Error("This newsletter is sending.");
    await ctx.db.delete(id);
  },
});

function renderCampaign(subject: string, preheader: string | undefined, body: string, unsubscribeUrl: string) {
  const hidden = preheader ? `<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(preheader)}</div>` : "";
  const footer = `You're receiving this because you subscribed on our website.${unsubscribeUrl ? ` <a href="${unsubscribeUrl}" style="color:#1f3954">Unsubscribe</a>.` : ""}`;
  return emailLayout(`${hidden}<h1 style="font-size:22px;margin:0 0 16px">${escapeHtml(subject)}</h1>${textToHtml(body)}`, footer);
}

export const sendTest = mutation({
  args: { id: v.id("campaigns"), to: v.string() },
  handler: async (ctx, { id, to }) => {
    const identity = await adminIdentity(ctx, "Editor", "newsletter");
    if (!emailConfigured()) throw new Error("Email sending isn't set up yet. Add a Resend key on Convex first.");
    const address = to.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(address)) throw new Error("Enter a valid email address for the test.");
    const campaign = await ctx.db.get(id);
    if (!campaign) throw new Error("This newsletter no longer exists.");
    await ctx.scheduler.runAfter(0, internal.newsletter.deliverTest, { to: address, subject: campaign.subject, preheader: campaign.preheader, body: campaign.body });
    await logActivity(ctx, identity.email, "Sent a test", "Newsletter", campaign.subject, address);
  },
});

export const deliverTest = internalAction({
  args: { to: v.string(), subject: v.string(), preheader: v.optional(v.string()), body: v.string() },
  handler: async (_ctx, { to, subject, preheader, body }) => {
    await sendEmail({ to: [to], subject: `[Test] ${subject}`, html: renderCampaign(subject, preheader, body, "") });
  },
});

export const sendCampaign = mutation({
  args: { id: v.id("campaigns") },
  handler: async (ctx, { id }) => {
    const identity = await adminIdentity(ctx, "Editor", "newsletter");
    const settings = await getCmsSettings(ctx);
    if (settings.requireApproval && identity.role !== "Owner") throw new Error("Sending a newsletter needs an Owner.");
    if (!emailConfigured()) throw new Error("Email sending isn't set up yet. Add a Resend key on Convex first.");
    if (!siteUrl()) throw new Error("Set SITE_URL on Convex so each email can carry an unsubscribe link.");
    const campaign = await ctx.db.get(id);
    if (!campaign) throw new Error("This newsletter no longer exists.");
    if (campaign.status !== "Draft" && campaign.status !== "Failed") throw new Error("This newsletter has already been sent.");
    if (campaign.body.trim().length < 20) throw new Error("The newsletter is too short to send.");
    const subscribers = (await ctx.db.query("subscribers").collect()).filter((row) => row.status === "Subscribed");
    if (!subscribers.length) throw new Error("There are no subscribers yet.");
    for (const subscriber of subscribers) {
      if (!subscriber.unsubscribeToken) await ctx.db.patch(subscriber._id, { unsubscribeToken: randomToken() });
    }
    await ctx.db.patch(id, { status: "Sending", recipients: subscribers.length, sentCount: 0, failedCount: 0, error: undefined, updatedAt: Date.now(), updatedBy: identity.email });
    await ctx.scheduler.runAfter(0, internal.newsletter.deliverCampaign, { id, cursor: 0 });
    await logActivity(ctx, identity.email, "Sent", "Newsletter", campaign.subject, `${subscribers.length} subscribers`);
  },
});

export const campaignBatch = internalQuery({
  args: { id: v.id("campaigns"), cursor: v.number() },
  handler: async (ctx, { id, cursor }) => {
    const campaign = await ctx.db.get(id);
    if (!campaign) return null;
    const subscribers = (await ctx.db.query("subscribers").withIndex("by_created_at").order("asc").collect()).filter((row) => row.status === "Subscribed");
    return {
      campaign: { subject: campaign.subject, preheader: campaign.preheader, body: campaign.body },
      batch: subscribers.slice(cursor, cursor + BATCH_SIZE).map((row) => ({ email: row.email, token: row.unsubscribeToken ?? "" })),
      done: cursor + BATCH_SIZE >= subscribers.length,
    };
  },
});

export const recordBatch = internalMutation({
  args: { id: v.id("campaigns"), sent: v.number(), failed: v.number(), error: v.optional(v.string()), done: v.boolean() },
  handler: async (ctx, { id, sent, failed, error, done }) => {
    const campaign = await ctx.db.get(id);
    if (!campaign) return;
    const sentCount = (campaign.sentCount ?? 0) + sent;
    const failedCount = (campaign.failedCount ?? 0) + failed;
    await ctx.db.patch(id, {
      sentCount,
      failedCount,
      error: error || campaign.error,
      status: done ? (sentCount === 0 ? "Failed" : "Sent") : "Sending",
      sentAt: done ? Date.now() : undefined,
      updatedAt: Date.now(),
    });
  },
});

export const deliverCampaign = internalAction({
  args: { id: v.id("campaigns"), cursor: v.number() },
  handler: async (ctx, { id, cursor }) => {
    const page = await ctx.runQuery(internal.newsletter.campaignBatch, { id, cursor });
    if (!page) return;
    const site = siteUrl();
    const emails = page.batch.map((recipient) => {
      const unsubscribeUrl = `${site}/unsubscribe?token=${recipient.token}`;
      return {
        to: [recipient.email],
        subject: page.campaign.subject,
        html: renderCampaign(page.campaign.subject, page.campaign.preheader, page.campaign.body, unsubscribeUrl),
        headers: { "List-Unsubscribe": `<${unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
      };
    });
    const result = emails.length ? await sendBatch(emails) : { sent: 0, failed: 0, reason: "" };
    await ctx.runMutation(internal.newsletter.recordBatch, { id, sent: result.sent, failed: result.failed, error: result.reason || undefined, done: page.done });
    if (!page.done) await ctx.scheduler.runAfter(1000, internal.newsletter.deliverCampaign, { id, cursor: cursor + BATCH_SIZE });
  },
});

/** One-click unsubscribe from the link in every newsletter. */
export const unsubscribe = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    if (token.length < 32) throw new Error("This unsubscribe link isn't valid.");
    const subscriber = await ctx.db.query("subscribers").withIndex("by_unsubscribe_token", (q) => q.eq("unsubscribeToken", token)).first();
    if (!subscriber) throw new Error("This unsubscribe link isn't valid or has already been used.");
    if (subscriber.status !== "Unsubscribed") await ctx.db.patch(subscriber._id, { status: "Unsubscribed", updatedAt: Date.now() });
    return { email: subscriber.email.replace(/^(.{2}).*(@.*)$/, "$1…$2") };
  },
});
