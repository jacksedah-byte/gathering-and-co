/**
 * Text message (SMS) and WhatsApp reminders through Sent (sent.dm), a single
 * API for both channels. Switches on when these are set on Convex:
 *   SENT_API_KEY      API key from sent.dm
 *   SENT_PROJECT_ID   Project ID from sent.dm
 *
 * Each event chooses whether reminders also go by SMS or WhatsApp in the CMS
 * (Registration → “Also send reminders by”). Every message is logged so the
 * team can see what left and what failed.
 */
import { v } from "convex/values";
import { internalAction, internalMutation, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { adminIdentity, cleanText, logActivity } from "./lib";

const SENT_SEND_URL = "https://api.sent.dm/v1/send";

export function messagingConfigured() {
  return Boolean(process.env.SENT_API_KEY && process.env.SENT_PROJECT_ID);
}

/** Which channels an event asks for. Email is always sent by the calendar reminder job. */
export function reminderChannels(value: unknown) {
  const text = typeof value === "string" ? value : "";
  return { sms: /sms/i.test(text), whatsapp: /whatsapp/i.test(text) };
}

/** Makes a phone number usable by the message service: 0712… → +254712…, 254… → +254…. */
export function normalisePhone(value: string | undefined) {
  const raw = (value ?? "").trim().replace(/[^\d+]/g, "");
  if (!raw) return "";
  if (raw.startsWith("+")) return raw.length >= 9 && raw.length <= 16 ? raw : "";
  if (raw.startsWith("254") && raw.length >= 12) return `+${raw}`;
  if (raw.startsWith("0") && raw.length >= 10) return `+254${raw.slice(1)}`;
  if (raw.startsWith("00") && raw.length >= 11) return `+${raw.slice(2)}`;
  return "";
}

export async function sendMessage(input: { to: string; message: string; channel: "sms" | "whatsapp" }) {
  const apiKey = process.env.SENT_API_KEY;
  const projectId = process.env.SENT_PROJECT_ID;
  if (!apiKey || !projectId) return { sent: false as const, reason: "The message service is not set up." };
  try {
    const response = await fetch(SENT_SEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "X-Project-Id": projectId, "Content-Type": "application/json" },
      body: JSON.stringify({ to: input.to, message: input.message, channel: input.channel }),
    });
    if (!response.ok) return { sent: false as const, reason: `Sent returned ${response.status}: ${(await response.text()).slice(0, 200)}` };
    return { sent: true as const };
  } catch (error) {
    return { sent: false as const, reason: error instanceof Error ? error.message.slice(0, 200) : "The message service could not be reached." };
  }
}

/** Admin: whether SMS and WhatsApp are switched on, and what has been sent recently. */
export const status = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const rows = await ctx.db.query("messageLog").withIndex("by_created_at").order("desc").take(100);
    return {
      configured: messagingConfigured(),
      env: { SENT_API_KEY: Boolean(process.env.SENT_API_KEY), SENT_PROJECT_ID: Boolean(process.env.SENT_PROJECT_ID) },
      rows,
    };
  },
});

export const logMessage = internalMutation({
  args: {
    to: v.string(),
    channel: v.union(v.literal("sms"), v.literal("whatsapp")),
    kind: v.string(),
    body: v.string(),
    status: v.union(v.literal("sent"), v.literal("failed")),
    error: v.optional(v.string()),
  },
  handler: async (ctx, entry) => {
    await ctx.db.insert("messageLog", {
      to: entry.to.slice(0, 200),
      channel: entry.channel,
      kind: entry.kind.slice(0, 80),
      body: entry.body.slice(0, 320),
      status: entry.status,
      error: entry.error?.slice(0, 300),
      createdAt: Date.now(),
    });
    const old = await ctx.db.query("messageLog").withIndex("by_created_at").order("asc").take(101);
    if (old.length > 100) {
      for (const row of old.slice(0, old.length - 100)) await ctx.db.delete(row._id);
    }
  },
});

function reminderText(input: { eventTitle: string; startsAt: number; venue: string; city: string; format: string; custom: string; name: string; code: string }) {
  const when = input.startsAt
    ? new Intl.DateTimeFormat("en-KE", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Nairobi" }).format(input.startsAt)
    : "";
  const where = [input.venue, input.city].filter(Boolean).join(", ") || input.format;
  const first = input.name.split(/\s+/)[0] ?? input.name;
  const custom = input.custom ? ` ${input.custom.replace(/\{name\}/g, first)}` : "";
  const text = `Reminder: ${input.eventTitle}.${when ? ` When: ${when}.` : ""}${where ? ` Where: ${where}.` : ""} Your code: ${input.code}.${custom}`;
  return text.slice(0, 480);
}

export const deliverReminder = internalAction({
  args: {
    eventTitle: v.string(),
    startsAt: v.number(),
    venue: v.string(),
    city: v.string(),
    format: v.string(),
    message: v.string(),
    channel: v.union(v.literal("sms"), v.literal("whatsapp")),
    recipients: v.array(v.object({ phone: v.string(), name: v.string(), code: v.string() })),
  },
  handler: async (ctx, a) => {
    if (!messagingConfigured()) return;
    let sent = 0;
    let failed = 0;
    let lastError: string | undefined;
    for (const person of a.recipients) {
      const message = reminderText({ eventTitle: a.eventTitle, startsAt: a.startsAt, venue: a.venue, city: a.city, format: a.format, custom: a.message, name: person.name, code: person.code });
      const result = await sendMessage({ to: person.phone, message, channel: a.channel });
      if (result.sent) sent += 1;
      else {
        failed += 1;
        lastError = result.reason;
      }
    }
    const label = a.channel === "sms" ? "SMS" : "WhatsApp";
    await ctx.runMutation(internal.messages.logMessage, {
      to: `${a.recipients.length} ${a.recipients.length === 1 ? "guest" : "guests"}`,
      channel: a.channel,
      kind: `Event reminder (${label})`,
      body: `${a.eventTitle}: reminder sent by ${label}.`,
      status: sent ? "sent" : "failed",
      error: failed ? `${failed} of ${a.recipients.length} could not be sent${lastError ? ` — ${lastError}` : ""}` : undefined,
    });
  },
});

export const deliverTest = internalAction({
  args: { to: v.string(), channel: v.union(v.literal("sms"), v.literal("whatsapp")), message: v.string() },
  handler: async (ctx, { to, channel, message }) => {
    const result = await sendMessage({ to, message, channel });
    await ctx.runMutation(internal.messages.logMessage, {
      to,
      channel,
      kind: "Test message",
      body: message,
      status: result.sent ? "sent" : "failed",
      error: result.sent ? undefined : result.reason,
    });
  },
});

/** Sends a test SMS or WhatsApp message from Connections, to check the message service works. */
export const sendTest = mutation({
  args: { to: v.string(), channel: v.union(v.literal("sms"), v.literal("whatsapp")), message: v.optional(v.string()) },
  handler: async (ctx, { to, channel, message }) => {
    const identity = await adminIdentity(ctx, "Editor", "events");
    if (!messagingConfigured()) throw new Error("Message sending isn't set up yet. Add SENT_API_KEY and SENT_PROJECT_ID on Convex first.");
    const phone = normalisePhone(to);
    if (!phone) throw new Error("Enter a phone number with the country code, for example +254712345678 or 0712345678.");
    const text = cleanText(message, 400) || "Test message from The Gathering & Co. If you received this, event reminders by text will work.";
    if (text.length < 5) throw new Error("Write a short test message.");
    await ctx.scheduler.runAfter(0, internal.messages.deliverTest, { to: phone, channel, message: text });
    await logActivity(ctx, identity.email, "Sent a test message", "Messages", channel === "sms" ? "SMS" : "WhatsApp", phone.replace(/\d(?=\d{3})/g, "•"));
    return phone;
  },
});
