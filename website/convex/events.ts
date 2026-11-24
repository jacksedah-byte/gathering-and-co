import { v } from "convex/values";
import { emit } from "./tgc";
import { internalAction, internalQuery, mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { adminIdentity, cleanText, EMAIL_PATTERN, logActivity } from "./lib";
import { emailConfigured, emailLayout, escapeHtml, sendEmail, siteUrl, textToHtml } from "./email";

type EventData = {
  startsAt?: number;
  endsAt?: number;
  venue?: string;
  city?: string;
  format?: string;
  eventStatus?: string;
  registration?: string;
  capacity?: number;
  waitlist?: boolean;
  registrationClosesAt?: number;
  confirmationMessage?: string;
  paymentInstructions?: string;
  paymentLink?: string;
};

function eventData(event: Doc<"entries">) {
  return (event.data ?? {}) as EventData;
}

async function confirmedCount(ctx: QueryCtx, eventId: Id<"entries">) {
  const rows = await ctx.db.query("registrations").withIndex("by_event", (q) => q.eq("eventId", eventId)).collect();
  return {
    confirmed: rows.filter((row) => row.status === "Confirmed").length,
    waitlist: rows.filter((row) => row.status === "Waitlist").length,
  };
}

async function availability(ctx: QueryCtx, event: Doc<"entries"> | null) {
  if (!event || event.deletedAt || event.collection !== "events" || event.status !== "Published") {
    return { open: false, reason: "This event isn't taking registrations.", remaining: null as number | null, waitlistOnly: false };
  }
  const data = eventData(event);
  const now = Date.now();
  if (data.registration !== "On this site") return { open: false, reason: "Registration for this event isn't handled on this site.", remaining: null, waitlistOnly: false };
  if (data.eventStatus === "Cancelled") return { open: false, reason: "This event has been cancelled.", remaining: null, waitlistOnly: false };
  if (data.eventStatus === "Postponed") return { open: false, reason: "This event has been postponed. Registration will reopen with the new date.", remaining: null, waitlistOnly: false };
  const closesAt = data.registrationClosesAt ?? data.startsAt;
  if (closesAt && closesAt < now) return { open: false, reason: "Registration has closed.", remaining: null, waitlistOnly: false };
  const { confirmed } = await confirmedCount(ctx, event._id);
  if (data.capacity && confirmed >= data.capacity) {
    return data.waitlist
      ? { open: true, reason: "This event is full. You can join the waitlist.", remaining: 0, waitlistOnly: true }
      : { open: false, reason: "This event is full.", remaining: 0, waitlistOnly: false };
  }
  return { open: true, reason: "", remaining: data.capacity ? data.capacity - confirmed : null, waitlistOnly: false };
}

function makeCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

async function uniqueCode(ctx: MutationCtx) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = makeCode();
    if (!(await ctx.db.query("registrations").withIndex("by_code", (q) => q.eq("code", code)).first())) return code;
  }
  throw new Error("Couldn't create a registration code. Please try again.");
}

/* Public ------------------------------------------------------------- */

export const registrationStatus = query({
  args: { eventId: v.string() },
  handler: async (ctx, { eventId }) => {
    const id = ctx.db.normalizeId("entries", eventId);
    return await availability(ctx, id ? await ctx.db.get(id) : null);
  },
});

type Ticket = { title: string; price: string; details: string };

function eventTickets(data: unknown): Ticket[] {
  const list = (data as { tickets?: unknown })?.tickets;
  if (!Array.isArray(list)) return [];
  return list
    .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === "object")
    .map((row) => ({ title: String(row.title ?? "").trim(), price: String(row.price ?? "").trim(), details: String(row.details ?? "").trim() }))
    .filter((row) => row.title);
}

function isFreePrice(price: string) {
  return !price || /^(free|0|kes\s*0|ksh\s*0)$/i.test(price.trim());
}

export const register = mutation({
  args: {
    eventId: v.string(),
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    organisation: v.optional(v.string()),
    consent: v.literal(true),
    consentText: v.string(),
    website: v.optional(v.string()),
    ticket: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (args.website?.trim()) return { status: "Confirmed" as const, code: "" };
    const id = ctx.db.normalizeId("entries", args.eventId);
    const event = id ? await ctx.db.get(id) : null;
    const state = await availability(ctx, event);
    if (!event || !state.open) throw new Error(state.reason || "This event isn't taking registrations.");
    const name = cleanText(args.name, 160);
    const email = args.email.trim().toLowerCase();
    if (name.length < 2) throw new Error("Enter your name.");
    if (email.length > 254 || !EMAIL_PATTERN.test(email)) throw new Error("Enter a valid email address.");

    const existing = await ctx.db.query("registrations").withIndex("by_event_email", (q) => q.eq("eventId", event._id).eq("email", email)).first();
    if (existing && existing.status !== "Cancelled") {
      return { status: existing.status, code: existing.code, duplicate: true };
    }
    const recent = await ctx.db.query("registrations").withIndex("by_created_at", (q) => q.gte("createdAt", Date.now() - 10 * 60_000)).take(121);
    if (recent.length > 120) throw new Error("We're receiving a lot of registrations right now. Please try again in a few minutes.");

    const tickets = eventTickets(event.data);
    const ticket = tickets.length ? tickets.find((item) => item.title === args.ticket) : undefined;
    if (tickets.length && !ticket) throw new Error("Choose a ticket type.");
    const status: Doc<"registrations">["status"] = state.waitlistOnly ? "Waitlist" : "Confirmed";
    const now = Date.now();
    const code = existing?.code ?? (await uniqueCode(ctx));
    const value = {
      eventId: event._id,
      name,
      email,
      phone: cleanText(args.phone, 40) || undefined,
      organisation: cleanText(args.organisation, 160) || undefined,
      status,
      code,
      ticket: ticket?.title,
      ticketPrice: ticket?.price || undefined,
      paymentStatus: ticket ? (isFreePrice(ticket.price) ? "Free" as const : "Unpaid" as const) : undefined,
      consentAt: now,
      consentText: cleanText(args.consentText, 400),
      createdAt: now,
      updatedAt: now,
    };
    if (existing) await ctx.db.patch(existing._id, { ...value, createdAt: existing.createdAt, checkedInAt: undefined });
    else await ctx.db.insert("registrations", value);
    await emit(ctx, "os", "registration.created", { eventTitle: event.title, eventCode: (event.data as Record<string, unknown>)?.gatherosCode ?? null, name: value.name, email: value.email, phone: value.phone, organisation: value.organisation, ticket: value.ticket ?? null });
    if (emailConfigured()) await ctx.scheduler.runAfter(0, internal.events.sendConfirmation, { code });
    return { status, code, duplicate: false };
  },
});

/** Lets a guest cancel with the code from their confirmation email. */
export const cancelByCode = mutation({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    const registration = await ctx.db.query("registrations").withIndex("by_code", (q) => q.eq("code", code.trim().toUpperCase())).first();
    if (!registration) throw new Error("We couldn't find that registration.");
    if (registration.status === "Cancelled") return { event: null, alreadyCancelled: true };
    const wasConfirmed = registration.status === "Confirmed";
    await ctx.db.patch(registration._id, { status: "Cancelled", updatedAt: Date.now() });
    if (wasConfirmed) await promoteWaitlist(ctx, registration.eventId);
    const event = await ctx.db.get(registration.eventId);
    return { event: event?.title ?? null, alreadyCancelled: false };
  },
});

async function promoteWaitlist(ctx: MutationCtx, eventId: Id<"entries">) {
  const event = await ctx.db.get(eventId);
  if (!event) return;
  const data = eventData(event);
  const { confirmed } = await confirmedCount(ctx, eventId);
  if (data.capacity && confirmed >= data.capacity) return;
  const next = (await ctx.db.query("registrations").withIndex("by_event", (q) => q.eq("eventId", eventId)).collect()).find((row) => row.status === "Waitlist");
  if (!next) return;
  await ctx.db.patch(next._id, { status: "Confirmed", updatedAt: Date.now() });
  if (emailConfigured()) await ctx.scheduler.runAfter(0, internal.events.sendConfirmation, { code: next.code, promoted: true });
}

export const registrationForEmailInternal = internalQuery({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    const registration = await ctx.db.query("registrations").withIndex("by_code", (q) => q.eq("code", code)).first();
    if (!registration) return null;
    const event = await ctx.db.get(registration.eventId);
    if (!event) return null;
    return { registration, event: { title: event.title, slug: event.slug, data: eventData(event) } };
  },
});

export const sendConfirmation = internalAction({
  args: { code: v.string(), promoted: v.optional(v.boolean()) },
  handler: async (ctx, { code, promoted }) => {
    const found = await ctx.runQuery(internal.events.registrationForEmailInternal, { code });
    if (!found) return;
    const { registration, event } = found;
    const when = event.data.startsAt
      ? new Intl.DateTimeFormat("en-KE", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Nairobi" }).format(event.data.startsAt)
      : "";
    const where = [event.data.venue, event.data.city].filter(Boolean).join(", ") || event.data.format || "";
    const site = siteUrl();
    const wording = await ctx.runQuery(internal.content.emailWording, { slug: "email-registration" });
    const heading = registration.status === "Waitlist" ? "You're on the waitlist" : promoted ? "A place has opened up for you" : wording.heading || "You're registered";
    const body = `<h1 style="font-size:22px;margin:0 0 12px">${heading}</h1>
<p style="margin:0 0 16px">Hello ${escapeHtml(registration.name)}, ${registration.status === "Waitlist" ? "we'll email you if a place becomes available for" : "your place is confirmed for"} <strong>${escapeHtml(event.title)}</strong>.</p>
<table role="presentation" style="margin:0 0 16px;font-size:14px">${when ? `<tr><td style="color:#5b6675;padding:2px 12px 2px 0">When</td><td>${escapeHtml(when)} (Nairobi time)</td></tr>` : ""}${where ? `<tr><td style="color:#5b6675;padding:2px 12px 2px 0">Where</td><td>${escapeHtml(where)}</td></tr>` : ""}<tr><td style="color:#5b6675;padding:2px 12px 2px 0">Your code</td><td style="font-weight:bold;letter-spacing:2px">${registration.code}</td></tr></table>
${registration.ticket ? `<p style="margin:0 0 16px"><strong>Ticket:</strong> ${escapeHtml(registration.ticket)}${registration.ticketPrice ? ` · ${escapeHtml(registration.ticketPrice)}` : ""}</p>` : ""}
${registration.paymentStatus === "Unpaid" && registration.status === "Confirmed" && event.data.paymentInstructions ? `<div style="margin:0 0 16px;padding:12px 14px;border-radius:10px;background:#eef8f2"><strong>How to pay</strong>${textToHtml(event.data.paymentInstructions)}<p style="margin:4px 0 0">Use your code <strong>${registration.code}</strong> as the reference.</p>${typeof event.data.paymentLink === "string" && /^https:\/\//.test(event.data.paymentLink) ? `<p style="margin:8px 0 0"><a href="${escapeHtml(event.data.paymentLink)}" style="color:#1f3954">Pay online</a></p>` : ""}</div>` : ""}
${event.data.confirmationMessage ? textToHtml(event.data.confirmationMessage) : ""}
${!wording.hidden && wording.body ? textToHtml(wording.body) : ""}
${site ? `<p style="margin:0 0 8px"><a href="${site}/events/${event.slug}" style="color:#1f3954">View the event</a></p>` : ""}`;
    const footer = site
      ? `Can't come? <a href="${site}/events/cancel?code=${registration.code}" style="color:#1f3954">Cancel your registration</a> so someone else can have your place.`
      : "Can't come? Reply to this email and we'll cancel your registration.";
    await sendEmail({ to: [registration.email], subject: `${heading}: ${event.title}`, html: emailLayout(body, footer) });
  },
});


/* CMS ----------------------------------------------------------------- */

export const registrationSummary = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const events = (await ctx.db.query("entries").withIndex("by_collection_order", (q) => q.eq("collection", "events")).collect()).filter((event) => !event.deletedAt);
    const result = [];
    for (const event of events) {
      const data = eventData(event);
      if (data.registration !== "On this site") continue;
      const rows = await ctx.db.query("registrations").withIndex("by_event", (q) => q.eq("eventId", event._id)).collect();
      result.push({
        id: event._id,
        title: event.title,
        status: event.status,
        startsAt: data.startsAt ?? null,
        capacity: data.capacity ?? null,
        confirmed: rows.filter((row) => row.status === "Confirmed").length,
        waitlist: rows.filter((row) => row.status === "Waitlist").length,
        checkedIn: rows.filter((row) => row.checkedInAt).length,
      });
    }
    return result.sort((a, b) => (b.startsAt ?? 0) - (a.startsAt ?? 0));
  },
});

export const listRegistrations = query({
  args: { eventId: v.id("entries") },
  handler: async (ctx, { eventId }) => {
    await adminIdentity(ctx);
    return await ctx.db.query("registrations").withIndex("by_event", (q) => q.eq("eventId", eventId)).collect();
  },
});

export const setPaymentStatus = mutation({
  args: { id: v.id("registrations"), paymentStatus: v.union(v.literal("Free"), v.literal("Unpaid"), v.literal("Paid")) },
  handler: async (ctx, { id, paymentStatus }) => {
    const identity = await adminIdentity(ctx, "Editor", "registrations");
    const registration = await ctx.db.get(id);
    if (!registration) throw new Error("This registration no longer exists.");
    await ctx.db.patch(id, { paymentStatus, updatedAt: Date.now() });
    await logActivity(ctx, identity.email, "Updated", "Registration", registration.name, `Payment: ${paymentStatus}`);
  },
});

export const checkIn = mutation({
  args: { id: v.id("registrations"), undo: v.optional(v.boolean()) },
  handler: async (ctx, { id, undo }) => {
    await adminIdentity(ctx, "Editor", "registrations");
    const registration = await ctx.db.get(id);
    if (!registration) throw new Error("This registration no longer exists.");
    if (!undo && registration.status === "Cancelled") throw new Error("This registration was cancelled.");
    await ctx.db.patch(id, { checkedInAt: undo ? undefined : Date.now(), updatedAt: Date.now() });
  },
});

export const updateRegistration = mutation({
  args: { id: v.id("registrations"), status: v.union(v.literal("Confirmed"), v.literal("Waitlist"), v.literal("Cancelled")) },
  handler: async (ctx, { id, status }) => {
    const identity = await adminIdentity(ctx, "Editor", "registrations");
    const registration = await ctx.db.get(id);
    if (!registration || registration.status === status) return;
    await ctx.db.patch(id, { status, updatedAt: Date.now() });
    if (registration.status === "Confirmed" && status === "Cancelled") await promoteWaitlist(ctx, registration.eventId);
    if (status === "Confirmed" && emailConfigured()) await ctx.scheduler.runAfter(0, internal.events.sendConfirmation, { code: registration.code, promoted: registration.status === "Waitlist" });
    await logActivity(ctx, identity.email, "Updated", "Registration", registration.name, status);
  },
});

export const addRegistration = mutation({
  args: { eventId: v.id("entries"), name: v.string(), email: v.string(), phone: v.optional(v.string()), organisation: v.optional(v.string()), sendEmail: v.boolean() },
  handler: async (ctx, args) => {
    const identity = await adminIdentity(ctx, "Editor", "registrations");
    const event = await ctx.db.get(args.eventId);
    if (!event || event.collection !== "events") throw new Error("Choose an event.");
    const email = args.email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email)) throw new Error("Enter a valid email address.");
    const existing = await ctx.db.query("registrations").withIndex("by_event_email", (q) => q.eq("eventId", event._id).eq("email", email)).first();
    if (existing && existing.status !== "Cancelled") throw new Error("This person is already registered.");
    const now = Date.now();
    const code = existing?.code ?? (await uniqueCode(ctx));
    const value = {
      eventId: event._id,
      name: cleanText(args.name, 160),
      email,
      phone: cleanText(args.phone, 40) || undefined,
      organisation: cleanText(args.organisation, 160) || undefined,
      status: "Confirmed" as const,
      code,
      consentAt: now,
      consentText: `Added by ${identity.email} on the guest's behalf.`,
      createdAt: now,
      updatedAt: now,
    };
    if (value.name.length < 2) throw new Error("Enter the guest's name.");
    if (existing) await ctx.db.patch(existing._id, value);
    else await ctx.db.insert("registrations", value);
    if (args.sendEmail && emailConfigured()) await ctx.scheduler.runAfter(0, internal.events.sendConfirmation, { code });
    await logActivity(ctx, identity.email, "Added guest", "Registration", value.name, event.title);
  },
});

export const deleteRegistration = mutation({
  args: { id: v.id("registrations") },
  handler: async (ctx, { id }) => {
    const identity = await adminIdentity(ctx, "Owner");
    const registration = await ctx.db.get(id);
    if (!registration) return;
    await ctx.db.delete(id);
    if (registration.status === "Confirmed") await promoteWaitlist(ctx, registration.eventId);
    await logActivity(ctx, identity.email, "Deleted", "Registration", registration.name);
  },
});

