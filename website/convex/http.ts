import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { helloHttp, inboxHttp, queryHttp } from "./tgc";
import { reportErrorHttp } from "./system";
import { paystackWebhook } from "./payments";

const http = httpRouter();

// The connection with the Knowledge Hub and GatherOS (see tgc.ts).
http.route({ path: "/tgc/hello", method: "POST", handler: helloHttp });
http.route({ path: "/tgc/inbox", method: "POST", handler: inboxHttp });
http.route({ path: "/tgc/query", method: "POST", handler: queryHttp });

/* ---------------- Newsletter results tracking ---------------- */

// A 1×1 transparent GIF. Returned by the open-tracking pixel.
const PIXEL = Uint8Array.from(atob("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"), (char) => char.charCodeAt(0));

const openPixel = httpAction(async (ctx, request) => {
  const url = new URL(request.url);
  const campaignId = url.searchParams.get("c") ?? "";
  const token = url.searchParams.get("r") ?? "";
  if (campaignId && token) {
    await ctx.runMutation(internal.newsletter.recordOpen, { campaignId, token }).catch(() => undefined);
  }
  return new Response(PIXEL.buffer as ArrayBuffer, {
    status: 200,
    headers: { "Content-Type": "image/gif", "Cache-Control": "no-store, max-age=0", "Content-Length": String(PIXEL.length) },
  });
});

const trackedClick = httpAction(async (ctx, request) => {
  const url = new URL(request.url);
  const campaignId = url.searchParams.get("c") ?? "";
  const token = url.searchParams.get("r") ?? "";
  const target = (url.searchParams.get("u") ?? "").replace(/&amp;/g, "&");
  const safe = /^https?:\/\//i.test(target) ? target : "";
  if (!safe) return new Response("Missing link.", { status: 400 });
  if (campaignId && token) {
    await ctx.runMutation(internal.newsletter.recordClick, { campaignId, token, url: safe }).catch(() => undefined);
  }
  return new Response(null, { status: 302, headers: { Location: safe, "Cache-Control": "no-store" } });
});

/** Checks Resend's webhook signature (Svix format) against RESEND_WEBHOOK_SECRET. */
async function validResendSignature(secret: string, body: string, headers: Headers) {
  const id = headers.get("svix-id") ?? "";
  const timestamp = headers.get("svix-timestamp") ?? "";
  const signatures = headers.get("svix-signature") ?? "";
  if (!id || !timestamp || !signatures) return false;
  const seconds = Number(timestamp);
  if (!Number.isFinite(seconds) || Math.abs(Math.floor(Date.now() / 1000) - seconds) > 5 * 60) return false;
  try {
    const keyText = secret.startsWith("whsec_") ? secret.slice(6) : secret;
    const keyBytes = Uint8Array.from(atob(keyText), (char) => char.charCodeAt(0));
    const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const digest = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${id}.${timestamp}.${body}`)));
    const expected = btoa(String.fromCharCode(...digest));
    return signatures.split(" ").some((part) => {
      const value = part.includes(",") ? part.slice(part.indexOf(",") + 1) : part;
      if (value.length !== expected.length) return false;
      let same = 0;
      for (let index = 0; index < value.length; index += 1) same |= value.charCodeAt(index) ^ expected.charCodeAt(index);
      return same === 0;
    });
  } catch {
    return false;
  }
}

/** Resend calls this address with delivery news. Add the URL and signing secret in Resend → Webhooks. */
const resendWebhook = httpAction(async (ctx, request) => {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) return new Response("Add RESEND_WEBHOOK_SECRET on Convex to accept delivery events.", { status: 503 });
  const body = await request.text();
  if (!(await validResendSignature(secret, body, request.headers))) return new Response("Invalid signature.", { status: 401 });
  let payload: {
    type?: string;
    data?: {
      to?: string | string[];
      tags?: { name?: string; value?: string }[] | Record<string, string>;
      click?: { link?: string };
      bounce?: { message?: string; type?: string; subType?: string };
      failed?: { reason?: string };
    };
  };
  try {
    payload = JSON.parse(body) as typeof payload;
  } catch {
    return new Response("Bad request.", { status: 400 });
  }
  const type = payload.type ?? "";
  const data = payload.data ?? {};
  const mapping: Record<string, "delivered" | "opened" | "clicked" | "bounced" | "complained"> = {
    "email.delivered": "delivered",
    "email.opened": "opened",
    "email.clicked": "clicked",
    "email.bounced": "bounced",
    "email.failed": "bounced",
    "email.complained": "complained",
  };
  const mapped = mapping[type];
  if (!mapped) return new Response("ok", { status: 200 });
  const recipients = Array.isArray(data.to) ? data.to : typeof data.to === "string" ? [data.to] : [];
  const tags = Array.isArray(data.tags) ? data.tags : data.tags && typeof data.tags === "object" ? Object.entries(data.tags).map(([name, value]) => ({ name, value: String(value) })) : [];
  const campaignId = tags.find((tag) => tag.name === "campaign")?.value;
  const detail = mapped === "bounced" ? data.bounce?.message || data.bounce?.type || data.failed?.reason || "The address could not receive the email." : undefined;
  await ctx.runMutation(internal.newsletter.recordProviderEvent, {
    type: mapped,
    emails: recipients,
    campaignId,
    url: mapped === "clicked" ? data.click?.link : undefined,
    detail,
  });
  return new Response("ok", { status: 200 });
});

http.route({ path: "/newsletter/open", method: "GET", handler: openPixel });
http.route({ path: "/newsletter/click", method: "GET", handler: trackedClick });
http.route({ path: "/resend/webhook", method: "POST", handler: resendWebhook });

/* ---------------- Payments and site health ---------------- */

// Paystack payment confirmations (see payments.ts).
http.route({ path: "/payments/paystack/webhook", method: "POST", handler: paystackWebhook });

// Errors reported by the public website's error pages (see system.ts).
http.route({ path: "/errors/report", method: "POST", handler: reportErrorHttp });

export default http;
