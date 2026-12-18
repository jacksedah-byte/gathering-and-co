/**
 * Online ticket payments through Paystack (card, M-Pesa and other methods
 * Paystack supports in Kenya). Switches on when these are set on Convex:
 *   PAYSTACK_SECRET_KEY   Paystack secret key (sk_live_… or sk_test_…)
 *   SITE_URL              Public site address, used for the return page and links
 *
 * The CMS turns it on per event with “Take ticket payments online”, and the
 * event's ticket prices hold the amount. Payments are confirmed twice: when the
 * visitor returns to the site, and by the Paystack webhook
 * (/payments/paystack/webhook), so a closed tab still marks the ticket paid.
 */
import { v } from "convex/values";
import { action, httpAction, internalAction, internalMutation, internalQuery, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { logActivity } from "./lib";
import { emailConfigured, emailLayout, escapeHtml, sendEmail, siteUrl } from "./email";

const PAYSTACK_API = "https://api.paystack.co";
const PRICE_CURRENCIES = ["KES", "USD", "GBP", "EUR", "TZS", "UGX", "ZAR", "NGN"] as const;

export function paystackConfigured() {
  return Boolean(process.env.PAYSTACK_SECRET_KEY);
}

type EventMoney = { onlinePayments?: boolean; ticketCurrency?: string };

/** "KES 2,500" or "2500" → 250000 (the smallest unit Paystack charges). Free or unclear → 0. */
export function priceInSubunits(price: string | undefined, fallbackCurrency: string) {
  const text = (price ?? "").trim();
  if (!text || /^(free|0)$/i.test(text)) return { amount: 0, currency: fallbackCurrency.toUpperCase(), display: "" };
  const match = text.replace(/,/g, "").match(/(\d+(?:\.\d{1,2})?)/);
  if (!match) return { amount: 0, currency: fallbackCurrency.toUpperCase(), display: "" };
  const main = Number(match[1]);
  if (!Number.isFinite(main) || main <= 0) return { amount: 0, currency: fallbackCurrency.toUpperCase(), display: "" };
  const written = text.toUpperCase().match(/\b(KSH|KES|USD|GBP|EUR|TZS|UGX|ZAR|NGN)\b/)?.[1];
  const currency = written === "KSH" ? "KES" : written && (PRICE_CURRENCIES as readonly string[]).includes(written) ? written : fallbackCurrency.toUpperCase();
  return { amount: Math.round(main * 100), currency, display: text };
}

function eventMoney(data: unknown): EventMoney {
  return (data ?? {}) as EventMoney;
}

type PaymentContext = {
  registration: Doc<"registrations">;
  eventTitle: string;
  eventSlug: string;
  currency: string;
  amount: number;
  display: string;
  onlineEnabled: boolean;
};

function buildContext(registration: Doc<"registrations">, event: Doc<"entries">): PaymentContext {
  const data = eventMoney(event.data);
  const money = priceInSubunits(registration.ticketPrice, data.ticketCurrency || "KES");
  return {
    registration,
    eventTitle: event.title,
    eventSlug: event.slug,
    currency: money.currency,
    amount: money.amount,
    display: money.display || registration.ticketPrice || "",
    onlineEnabled: data.onlinePayments === true && money.amount > 0 && paystackConfigured(),
  };
}

async function contextForCode(ctx: QueryCtx, code: string) {
  const registration = await ctx.db
    .query("registrations")
    .withIndex("by_code", (q) => q.eq("code", code.trim().toUpperCase()))
    .first();
  if (!registration) return null;
  const event = await ctx.db.get(registration.eventId);
  if (!event || event.deletedAt) return null;
  return buildContext(registration, event);
}

/** Public: what the payment page needs to show for a registration code. */
export const paymentInfo = query({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    const entry = await contextForCode(ctx, code);
    if (!entry) return null;
    const { registration, eventTitle, eventSlug, currency, amount, display, onlineEnabled } = entry;
    return {
      eventTitle,
      eventSlug,
      name: registration.name,
      ticket: registration.ticket ?? null,
      price: display,
      currency,
      amountSubunits: amount,
      paymentStatus: registration.paymentStatus ?? "Unpaid",
      paidAt: registration.paidAt ?? null,
      onlineConfigured: paystackConfigured(),
      onlineEnabled,
      registrationStatus: registration.status,
    };
  },
});

export const paymentContext = internalQuery({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    const entry = await contextForCode(ctx, code);
    if (!entry) return null;
    return {
      registrationId: entry.registration._id,
      code: entry.registration.code,
      email: entry.registration.email,
      name: entry.registration.name,
      status: entry.registration.status,
      paymentStatus: entry.registration.paymentStatus ?? "Unpaid",
      eventTitle: entry.eventTitle,
      eventSlug: entry.eventSlug,
      currency: entry.currency,
      amount: entry.amount,
      display: entry.display,
      onlineEnabled: entry.onlineEnabled,
    };
  },
});

export const paymentContextByRef = internalQuery({
  args: { reference: v.string() },
  handler: async (ctx, { reference }) => {
    const registration = await ctx.db
      .query("registrations")
      .withIndex("by_payment_ref", (q) => q.eq("paymentRef", reference))
      .first();
    if (!registration) return null;
    const event = await ctx.db.get(registration.eventId);
    if (!event || event.deletedAt) return null;
    const entry = buildContext(registration, event);
    return {
      registrationId: entry.registration._id,
      code: entry.registration.code,
      email: entry.registration.email,
      name: entry.registration.name,
      status: entry.registration.status,
      paymentStatus: entry.registration.paymentStatus ?? "Unpaid",
      eventTitle: entry.eventTitle,
      eventSlug: entry.eventSlug,
      currency: entry.currency,
      amount: entry.amount,
    };
  },
});

export const savePaymentRef = internalMutation({
  args: { id: v.id("registrations"), reference: v.string() },
  handler: async (ctx, { id, reference }) => {
    await ctx.db.patch(id, { paymentRef: reference, updatedAt: Date.now() });
  },
});

/** Starts a Paystack checkout for a confirmed, unpaid ticket and returns the page to send the guest to. */
export const startTicketPayment = action({
  args: { code: v.string() },
  handler: async (ctx, { code }): Promise<{ authorizationUrl: string; reference: string }> => {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) throw new Error("Online payments aren't switched on yet. Add PAYSTACK_SECRET_KEY on Convex first.");
    const context = await ctx.runQuery(internal.payments.paymentContext, { code });
    if (!context) throw new Error("We couldn't find that registration. Check the code in your confirmation email.");
    if (context.status !== "Confirmed") throw new Error("Only confirmed registrations can be paid. Join the waitlist or contact us if you're unsure.");
    if (context.paymentStatus === "Paid") throw new Error("This ticket is already paid. Nothing more to do.");
    if (!context.onlineEnabled) throw new Error("Online payment isn't switched on for this ticket. Follow the payment instructions in your confirmation email or contact us.");
    const reference = `TGC-${context.code}-${Date.now().toString(36).toUpperCase()}`;
    const site = siteUrl();
    let response: Response;
    try {
      response = await fetch(`${PAYSTACK_API}/transaction/initialize`, {
        method: "POST",
        headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          email: context.email,
          amount: context.amount,
          currency: context.currency,
          reference,
          ...(site ? { callback_url: `${site}/events/pay/callback` } : {}),
          metadata: { code: context.code, eventSlug: context.eventSlug, eventTitle: context.eventTitle, name: context.name },
        }),
      });
    } catch {
      throw new Error("We couldn't reach the payment service. Please try again in a moment.");
    }
    const answer = (await response.json().catch(() => null)) as { status?: boolean; message?: string; data?: { authorization_url?: string } } | null;
    if (!response.ok || !answer?.status || !answer.data?.authorization_url) {
      throw new Error(answer?.message ? `The payment service said: ${answer.message.slice(0, 140)}` : "The payment service didn't answer properly. Please try again.");
    }
    await ctx.runMutation(internal.payments.savePaymentRef, { id: context.registrationId, reference });
    return { authorizationUrl: answer.data.authorization_url, reference };
  },
});

async function markPaidInternal(
  ctx: MutationCtx,
  registration: Doc<"registrations">,
  reference: string,
  actor: string,
  amountPaid?: number,
) {
  if (registration.paymentStatus === "Paid") return { alreadyPaid: true as const };
  const event = await ctx.db.get(registration.eventId);
  if (event) {
    const money = priceInSubunits(registration.ticketPrice, eventMoney(event.data).ticketCurrency || "KES");
    if (amountPaid !== undefined && money.amount > 0 && amountPaid + 1 < money.amount) {
      return { alreadyPaid: false as const, underpaid: true as const };
    }
  }
  const now = Date.now();
  await ctx.db.patch(registration._id, {
    paymentStatus: "Paid",
    paidAt: now,
    paymentRef: reference || registration.paymentRef,
    updatedAt: now,
  });
  await logActivity(ctx, actor, "Marked paid", "Registration", registration.name, `${registration.ticket ?? "Ticket"} · ${reference}`);
  if (emailConfigured()) await ctx.scheduler.runAfter(0, internal.payments.deliverReceipt, { code: registration.code });
  return { alreadyPaid: false as const, underpaid: false as const };
}

export const markPaid = internalMutation({
  args: { reference: v.string(), code: v.optional(v.string()), amountSubunits: v.optional(v.number()), actor: v.optional(v.string()) },
  handler: async (ctx, { reference, code, amountSubunits, actor }) => {
    let registration = reference
      ? await ctx.db.query("registrations").withIndex("by_payment_ref", (q) => q.eq("paymentRef", reference)).first()
      : null;
    if (!registration && code) {
      registration = await ctx.db.query("registrations").withIndex("by_code", (q) => q.eq("code", code.trim().toUpperCase())).first();
    }
    if (!registration) return { found: false as const, paid: false as const };
    const result = await markPaidInternal(ctx, registration, reference, actor ?? "Payment", amountSubunits);
    return { found: true as const, paid: !result.alreadyPaid && !("underpaid" in result && result.underpaid), code: registration.code };
  },
});

/** Checks a payment with Paystack and marks the ticket paid when it went through. Safe to call more than once. */
export const verifyTicketPayment = action({
  args: { reference: v.string() },
  handler: async (ctx, { reference }): Promise<{ status: "paid" | "pending" | "failed" | "unknown"; code: string | null; eventSlug: string | null }> => {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    const ref = reference.trim().slice(0, 100);
    if (!secret) throw new Error("Online payments aren't switched on yet. Add PAYSTACK_SECRET_KEY on Convex first.");
    if (!/^[A-Za-z0-9._-]{6,100}$/.test(ref)) throw new Error("That payment reference isn't valid.");
    const context = await ctx.runQuery(internal.payments.paymentContextByRef, { reference: ref });
    if (!context) return { status: "unknown", code: null, eventSlug: null };
    if (context.paymentStatus === "Paid") return { status: "paid", code: context.code, eventSlug: context.eventSlug };
    type VerifyAnswer = { status?: boolean; data?: { status?: string; amount?: number; currency?: string } };
    let answer: VerifyAnswer | null = null;
    try {
      const response = await fetch(`${PAYSTACK_API}/transaction/verify/${encodeURIComponent(ref)}`, { headers: { Authorization: `Bearer ${secret}` } });
      answer = (await response.json().catch(() => null)) as VerifyAnswer | null;
      if (!response.ok || !answer?.status) return { status: "pending", code: context.code, eventSlug: context.eventSlug };
    } catch {
      return { status: "pending", code: context.code, eventSlug: context.eventSlug };
    }
    const state = answer?.data?.status;
    if (state === "success") {
      const result = await ctx.runMutation(internal.payments.markPaid, { reference: ref, code: context.code, amountSubunits: Number(answer?.data?.amount) || undefined, actor: "Paystack" });
      if (result.found && !result.paid) return { status: "failed", code: context.code, eventSlug: context.eventSlug };
      return { status: "paid", code: context.code, eventSlug: context.eventSlug };
    }
    if (state === "failed" || state === "reversed") return { status: "failed", code: context.code, eventSlug: context.eventSlug };
    return { status: "pending", code: context.code, eventSlug: context.eventSlug };
  },
});

export const deliverReceipt = internalAction({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    const found = await ctx.runQuery(internal.events.registrationForEmailInternal, { code });
    if (!found || found.registration.paymentStatus !== "Paid") return;
    const { registration, event } = found;
    const site = siteUrl();
    const paid = registration.paidAt ? new Intl.DateTimeFormat("en-KE", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Nairobi" }).format(registration.paidAt) : "";
    const subject = `Payment received: ${event.title}`;
    const body = `<h1 style="font-size:22px;margin:0 0 12px">Payment received</h1>
<p style="margin:0 0 16px">Hello ${escapeHtml(registration.name)}, thank you. Your payment for <strong>${escapeHtml(event.title)}</strong> has gone through.</p>
<table role="presentation" style="margin:0 0 16px;font-size:14px">${registration.ticket ? `<tr><td style="color:#5b6675;padding:2px 12px 2px 0">Ticket</td><td>${escapeHtml(registration.ticket)}</td></tr>` : ""}${registration.ticketPrice ? `<tr><td style="color:#5b6675;padding:2px 12px 2px 0">Amount</td><td>${escapeHtml(registration.ticketPrice)}</td></tr>` : ""}${paid ? `<tr><td style="color:#5b6675;padding:2px 12px 2px 0">Paid</td><td>${escapeHtml(paid)} (Nairobi time)</td></tr>` : ""}<tr><td style="color:#5b6675;padding:2px 12px 2px 0">Your code</td><td style="font-weight:bold;letter-spacing:2px">${registration.code}</td></tr></table>
<p style="margin:0 0 16px">Keep this email as your receipt. Your ticket is confirmed.</p>
${site ? `<p style="margin:0 0 8px"><a href="${site}/events/${event.slug}" style="color:#1f3954">View the event</a></p>` : ""}`;
    const sent = await sendEmail({ to: [registration.email], subject, html: emailLayout(body) });
    await ctx.runMutation(internal.emailLog.log, { to: registration.email, subject, kind: "Payment receipt", status: sent.sent ? "sent" : "failed", error: sent.sent ? undefined : sent.reason });
  },
});

function hex(buffer: ArrayBuffer) {
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Paystack calls this address when a payment succeeds. The signature proves the message is genuine. */
export const paystackWebhook = httpAction(async (ctx, request) => {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return new Response("Payments are not set up.", { status: 503 });
  const body = await request.text();
  const given = request.headers.get("x-paystack-signature") ?? "";
  try {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
    const expected = hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body)));
    if (!given || given.length !== expected.length || !given.split("").every((char, index) => char === expected[index])) {
      return new Response("Invalid signature.", { status: 401 });
    }
  } catch {
    return new Response("Could not check the signature.", { status: 500 });
  }
  let payload: { event?: string; data?: { reference?: string; amount?: number; metadata?: { code?: string } } };
  try {
    payload = JSON.parse(body) as typeof payload;
  } catch {
    return new Response("Bad request.", { status: 400 });
  }
  if (payload.event === "charge.success" && payload.data) {
    const reference = String(payload.data.reference ?? "");
    const code = typeof payload.data.metadata?.code === "string" ? payload.data.metadata.code : undefined;
    if (reference || code) {
      await ctx.runMutation(internal.payments.markPaid, {
        reference,
        code,
        amountSubunits: Number(payload.data.amount) || undefined,
        actor: "Paystack webhook",
      });
    }
  }
  return new Response("ok", { status: 200 });
});

