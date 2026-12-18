import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery, mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { adminIdentity, cleanText, EMAIL_PATTERN, getCmsSettings, logActivity, randomToken } from "./lib";
import { emit } from "./tgc";
import { emailConfigured, emailLayout, escapeHtml, sendBatch, sendEmail, siteUrl, textToHtml } from "./email";

const BATCH_SIZE = 90;

export const status = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const subscribers = await ctx.db.query("subscribers").collect();
    const bySource = new Map<string, number>();
    for (const row of subscribers) {
      if (row.status !== "Subscribed") continue;
      const source = row.source || "website";
      bySource.set(source, (bySource.get(source) ?? 0) + 1);
    }
    return {
      emailConfigured: emailConfigured(),
      siteUrlConfigured: Boolean(siteUrl()),
      subscribed: subscribers.filter((row) => row.status === "Subscribed").length,
      pending: subscribers.filter((row) => row.status === "Pending").length,
      segments: [...bySource.entries()].map(([source, count]) => ({ source, count })).sort((a, b) => b.count - a.count),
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
  args: { id: v.optional(v.id("campaigns")), subject: v.string(), preheader: v.optional(v.string()), body: v.string(), audience: v.optional(v.string()), scheduledAt: v.optional(v.union(v.number(), v.null())) },
  handler: async (ctx, { id, subject, preheader, body, audience, scheduledAt }) => {
    const identity = await adminIdentity(ctx, "Editor", "newsletter");
    if (scheduledAt && scheduledAt <= Date.now()) throw new Error("Choose a future date and time to send.");
    const value = {
      subject: cleanText(subject, 160),
      preheader: cleanText(preheader, 160) || undefined,
      body: cleanText(body, 30000),
      audience: cleanText(audience, 200) || undefined,
      ...(scheduledAt !== undefined ? { scheduledAt: scheduledAt && scheduledAt > 0 ? scheduledAt : undefined } : {}),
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

function trackingBase() {
  return (process.env.CONVEX_SITE_URL ?? "").replace(/\/+$/, "");
}

/** Wraps links for click counting and adds an invisible open pixel. Does nothing when the site address is unknown. */
function addTracking(html: string, campaignId: string, token: string) {
  const base = trackingBase();
  if (!base) return { html, tracked: false };
  const wrapped = html.replace(/href="(https?:\/\/[^"\s]+)"/g, (_match, url: string) => `href="${base}/newsletter/click?c=${encodeURIComponent(campaignId)}&r=${encodeURIComponent(token)}&u=${encodeURIComponent(url)}"`);
  const pixel = `<img src="${base}/newsletter/open?c=${encodeURIComponent(campaignId)}&r=${encodeURIComponent(token)}" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0">`;
  return { html: `${wrapped}${pixel}`, tracked: true };
}

function renderCampaign(subject: string, preheader: string | undefined, body: string, unsubscribeUrl: string, tracking?: { campaignId: string; token: string }) {
  const hidden = preheader ? `<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(preheader)}</div>` : "";
  const footer = `You're receiving this because you subscribed on our website.${unsubscribeUrl ? ` <a href="${unsubscribeUrl}" style="color:#1f3954">Unsubscribe</a>.` : ""}`;
  const content = tracking ? addTracking(textToHtml(body), tracking.campaignId, tracking.token).html : textToHtml(body);
  return emailLayout(`${hidden}<h1 style="font-size:22px;margin:0 0 16px">${escapeHtml(subject)}</h1>${content}`, footer);
}

/* ---------------- Results tracking ---------------- */

async function recordEvent(
  ctx: MutationCtx,
  campaignId: Id<"campaigns">,
  email: string,
  type: Doc<"campaignEvents">["type"],
  url?: string,
  detail?: string,
) {
  const address = email.trim().toLowerCase().slice(0, 254);
  if (!address) return;
  // Opens, clicks, deliveries and unsubscribes count once per person (clicks once per link).
  const existing = await ctx.db.query("campaignEvents").withIndex("by_campaign_email", (q) => q.eq("campaignId", campaignId).eq("email", address)).collect();
  const duplicate = existing.some((row) => row.type === type && (type !== "clicked" || row.url === url));
  if (duplicate && type !== "bounced") return;
  await ctx.db.insert("campaignEvents", {
    campaignId,
    email: address,
    type,
    url: url?.slice(0, 500) || undefined,
    detail: detail?.slice(0, 200) || undefined,
    at: Date.now(),
  });
}

async function subscriberForToken(ctx: MutationCtx, token: string) {
  if (token.length < 32) return null;
  return await ctx.db.query("subscribers").withIndex("by_unsubscribe_token", (q) => q.eq("unsubscribeToken", token)).first();
}

/** Called by the invisible image in each newsletter: records one open. */
export const recordOpen = internalMutation({
  args: { campaignId: v.string(), token: v.string() },
  handler: async (ctx, { campaignId, token }) => {
    const id = ctx.db.normalizeId("campaigns", campaignId);
    if (!id) return;
    const subscriber = await subscriberForToken(ctx, token);
    if (!subscriber) return;
    const campaign = await ctx.db.get(id);
    if (!campaign || campaign.status === "Draft" || campaign.status === "Failed") return;
    await recordEvent(ctx, id, subscriber.email, "opened");
  },
});

/** Called when a link in a newsletter is clicked: records the click, then sends the visitor on. */
export const recordClick = internalMutation({
  args: { campaignId: v.string(), token: v.string(), url: v.string() },
  handler: async (ctx, { campaignId, token, url }) => {
    const id = ctx.db.normalizeId("campaigns", campaignId);
    if (!id || !/^https?:\/\//i.test(url)) return;
    const subscriber = await subscriberForToken(ctx, token);
    if (!subscriber) return;
    const campaign = await ctx.db.get(id);
    if (!campaign || campaign.status === "Draft" || campaign.status === "Failed") return;
    await recordEvent(ctx, id, subscriber.email, "clicked", url);
  },
});

/** Delivery news from Resend's webhook: delivered, opened, clicked, bounced or complained. */
export const recordProviderEvent = internalMutation({
  args: {
    type: v.union(v.literal("delivered"), v.literal("opened"), v.literal("clicked"), v.literal("bounced"), v.literal("complained")),
    emails: v.array(v.string()),
    campaignId: v.optional(v.string()),
    url: v.optional(v.string()),
    detail: v.optional(v.string()),
  },
  handler: async (ctx, { type, emails, campaignId, url, detail }) => {
    if (!campaignId) return;
    const id = ctx.db.normalizeId("campaigns", campaignId);
    if (!id) return;
    const campaign = await ctx.db.get(id);
    if (!campaign) return;
    for (const email of emails.slice(0, 50)) {
      await recordEvent(ctx, id, email, type, type === "clicked" ? url : undefined, detail);
    }
  },
});

/** Results for every recent newsletter, and the latest bounces and complaints for the bounce log. */
export const campaignStats = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const campaigns = await ctx.db.query("campaigns").withIndex("by_updated_at").order("desc").take(100);
    const stats: Record<string, { delivered: number; opened: number; clicked: number; bounced: number; complained: number; unsubscribed: number }> = {};
    for (const campaign of campaigns) {
      const events = await ctx.db.query("campaignEvents").withIndex("by_campaign", (q) => q.eq("campaignId", campaign._id)).collect();
      const count = (type: Doc<"campaignEvents">["type"]) => new Set(events.filter((row) => row.type === type).map((row) => row.email)).size;
      stats[campaign._id] = {
        delivered: count("delivered"),
        opened: count("opened"),
        clicked: count("clicked"),
        // Bounces are counted per message, since one address can bounce more than once.
        bounced: events.filter((row) => row.type === "bounced").length,
        complained: count("complained"),
        unsubscribed: count("unsubscribed"),
      };
    }
    const subjects = new Map(campaigns.map((campaign) => [campaign._id as string, campaign.subject]));
    const bounced = await ctx.db.query("campaignEvents").withIndex("by_type", (q) => q.eq("type", "bounced")).order("desc").take(60);
    const complained = await ctx.db.query("campaignEvents").withIndex("by_type", (q) => q.eq("type", "complained")).order("desc").take(60);
    const problems = [...bounced, ...complained]
      .sort((a, b) => b.at - a.at)
      .slice(0, 60)
      .map((row) => ({ id: row._id, campaignId: row.campaignId, campaignSubject: subjects.get(row.campaignId) ?? "Newsletter", email: row.email, type: row.type, detail: row.detail ?? null, at: row.at }));
    return {
      stats,
      problems,
      webhookConfigured: Boolean(process.env.RESEND_WEBHOOK_SECRET),
      trackingConfigured: Boolean(trackingBase()),
    };
  },
});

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
  handler: async (ctx, { to, subject, preheader, body }) => {
    const sent = await sendEmail({ to: [to], subject: `[Test] ${subject}`, html: renderCampaign(subject, preheader, body, "") });
    await ctx.runMutation(internal.emailLog.log, { to, subject: `[Test] ${subject}`, kind: "Newsletter test", status: sent.sent ? "sent" : "failed", error: sent.sent ? undefined : sent.reason });
  },
});

/** Sends the double opt-in email with the link that confirms a newsletter sign-up. */
export const sendConfirmEmail = internalAction({
  args: { email: v.string(), token: v.string() },
  handler: async (ctx, { email, token }) => {
    const url = `${siteUrl()}/confirm-subscription?token=${encodeURIComponent(token)}`;
    const subject = "Confirm your subscription";
    const html = emailLayout(
      `<h1 style="font-size:22px;margin:0 0 12px">One more step</h1>${textToHtml(`Hello,\n\nPlease confirm that you want to receive the newsletter from The Gathering & Co.\n\n[Confirm my subscription](${url})\n\nIf you did not sign up, ignore this email and you will not be added to the list.`)}`,
    );
    const sent = await sendEmail({ to: [email], subject, html });
    await ctx.runMutation(internal.emailLog.log, { to: email, subject, kind: "Subscription confirmation", status: sent.sent ? "sent" : "failed", error: sent.sent ? undefined : sent.reason });
  },
});

/** Confirms a newsletter sign-up from the link in the confirmation email. */
export const confirmSubscription = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    if (token.length < 32) throw new Error("This confirmation link isn't valid.");
    const subscriber = await ctx.db.query("subscribers").withIndex("by_confirm_token", (q) => q.eq("confirmToken", token)).first();
    if (!subscriber) {
      throw new Error("This confirmation link isn't valid or has already been used. If you're already on the list, there is nothing more to do.");
    }
    if (subscriber.status !== "Subscribed") {
      await ctx.db.patch(subscriber._id, { status: "Subscribed", confirmToken: undefined, confirmedAt: Date.now(), updatedAt: Date.now() });
      await emit(ctx, "os", "subscriber.created", { email: subscriber.email });
    }
    return { email: subscriber.email };
  },
});

function matchesAudience(subscriber: Doc<"subscribers">, audience?: string) {
  if (!audience) return true;
  return (subscriber.source || "website").trim().toLowerCase() === audience.trim().toLowerCase();
}

async function startCampaign(ctx: MutationCtx, id: Id<"campaigns">, actorEmail: string) {
  if (!emailConfigured()) throw new Error("Email sending isn't set up yet. Add a Resend key on Convex first.");
  if (!siteUrl()) throw new Error("Set SITE_URL on Convex so each email can carry an unsubscribe link.");
  const campaign = await ctx.db.get(id);
  if (!campaign) throw new Error("This newsletter no longer exists.");
  if (campaign.status !== "Draft" && campaign.status !== "Failed") throw new Error("This newsletter has already been sent.");
  if (campaign.body.trim().length < 20) throw new Error("The newsletter is too short to send.");
  const subscribers = (await ctx.db.query("subscribers").collect()).filter((row) => row.status === "Subscribed" && matchesAudience(row, campaign.audience));
  if (!subscribers.length) throw new Error("There are no subscribers in this group yet.");
  for (const subscriber of subscribers) {
    if (!subscriber.unsubscribeToken) await ctx.db.patch(subscriber._id, { unsubscribeToken: randomToken() });
  }
  await ctx.db.patch(id, { status: "Sending", recipients: subscribers.length, sentCount: 0, failedCount: 0, error: undefined, scheduledAt: undefined, updatedAt: Date.now(), updatedBy: actorEmail });
  await ctx.scheduler.runAfter(0, internal.newsletter.deliverCampaign, { id, cursor: 0 });
  await logActivity(ctx, actorEmail, "Sent", "Newsletter", campaign.subject, `${subscribers.length} subscribers`);
}

export const sendCampaign = mutation({
  args: { id: v.id("campaigns") },
  handler: async (ctx, { id }) => {
    const identity = await adminIdentity(ctx, "Editor", "newsletter");
    const settings = await getCmsSettings(ctx);
    if (settings.requireApproval && identity.role !== "Owner") throw new Error("Sending a newsletter needs an Owner.");
    await startCampaign(ctx, id, identity.email);
  },
});

/** Picks a send time. The scheduled-send cron starts it when the time arrives. */
export const scheduleCampaign = mutation({
  args: { id: v.id("campaigns"), at: v.union(v.number(), v.null()) },
  handler: async (ctx, { id, at }) => {
    const identity = await adminIdentity(ctx, "Editor", "newsletter");
    const settings = await getCmsSettings(ctx);
    if (settings.requireApproval && identity.role !== "Owner") throw new Error("Scheduling a newsletter needs an Owner.");
    const campaign = await ctx.db.get(id);
    if (!campaign) throw new Error("This newsletter no longer exists.");
    if (campaign.status !== "Draft" && campaign.status !== "Failed") throw new Error("This newsletter has already been sent.");
    if (at && at <= Date.now()) throw new Error("Choose a future date and time to send.");
    await ctx.db.patch(id, { scheduledAt: at ?? undefined, updatedAt: Date.now(), updatedBy: identity.email });
    await logActivity(ctx, identity.email, at ? "Scheduled" : "Unscheduled", "Newsletter", campaign.subject, at ? new Date(at).toISOString().slice(0, 16).replace("T", " ") : undefined);
  },
});

/** Runs every few minutes: starts any newsletter whose send time has come. */
export const sendDueCampaigns = internalMutation({
  args: {},
  handler: async (ctx) => {
    const drafts = await ctx.db.query("campaigns").collect();
    const now = Date.now();
    for (const campaign of drafts) {
      if (campaign.status !== "Draft" || !campaign.scheduledAt || campaign.scheduledAt > now) continue;
      try {
        await startCampaign(ctx, campaign._id, "Schedule");
      } catch (error) {
        await ctx.db.patch(campaign._id, { scheduledAt: undefined, error: error instanceof Error ? error.message : "Scheduled send failed", updatedAt: now });
      }
    }
  },
});

export const campaignBatch = internalQuery({
  args: { id: v.id("campaigns"), cursor: v.number() },
  handler: async (ctx, { id, cursor }) => {
    const campaign = await ctx.db.get(id);
    if (!campaign) return null;
    const subscribers = (await ctx.db.query("subscribers").withIndex("by_created_at").order("asc").collect()).filter((row) => row.status === "Subscribed");
    const chosen = subscribers.filter((row) => matchesAudience(row, campaign.audience));
    return {
      campaign: { subject: campaign.subject, preheader: campaign.preheader, body: campaign.body },
      batch: chosen.slice(cursor, cursor + BATCH_SIZE).map((row) => ({ email: row.email, token: row.unsubscribeToken ?? "" })),
      done: cursor + BATCH_SIZE >= chosen.length,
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
    const provider = trackingBase();
    const emails = page.batch.map((recipient) => {
      const unsubscribeUrl = `${site}/unsubscribe?token=${recipient.token}${provider ? `&c=${encodeURIComponent(id)}` : ""}`;
      return {
        to: [recipient.email],
        subject: page.campaign.subject,
        html: renderCampaign(page.campaign.subject, page.campaign.preheader, page.campaign.body, unsubscribeUrl, { campaignId: id, token: recipient.token }),
        headers: { "List-Unsubscribe": `<${unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
        tags: [{ name: "campaign", value: id as string }],
      };
    });
    const result = emails.length ? await sendBatch(emails) : { sent: 0, failed: 0, reason: "" };
    await ctx.runMutation(internal.newsletter.recordBatch, { id, sent: result.sent, failed: result.failed, error: result.reason || undefined, done: page.done });
    if (!page.done) await ctx.scheduler.runAfter(1000, internal.newsletter.deliverCampaign, { id, cursor: cursor + BATCH_SIZE });
  },
});

/** One-click unsubscribe from the link in every newsletter. */
export const unsubscribe = mutation({
  args: { token: v.string(), campaignId: v.optional(v.string()) },
  handler: async (ctx, { token, campaignId }) => {
    if (token.length < 32) throw new Error("This unsubscribe link isn't valid.");
    const subscriber = await ctx.db.query("subscribers").withIndex("by_unsubscribe_token", (q) => q.eq("unsubscribeToken", token)).first();
    if (!subscriber) throw new Error("This unsubscribe link isn't valid or has already been used.");
    if (subscriber.status !== "Unsubscribed") await ctx.db.patch(subscriber._id, { status: "Unsubscribed", updatedAt: Date.now() });
    const campaignIdValue = campaignId ? ctx.db.normalizeId("campaigns", campaignId) : null;
    if (campaignIdValue) {
      const campaign = await ctx.db.get(campaignIdValue);
      if (campaign) await recordEvent(ctx, campaignIdValue, subscriber.email, "unsubscribed");
    }
    return { email: subscriber.email.replace(/^(.{2}).*(@.*)$/, "$1…$2") };
  },
});
