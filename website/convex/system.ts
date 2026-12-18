/**
 * Site health: problems reported by the public website, and the regular check
 * that the website is up. When the site goes down or comes back, an alert email
 * goes to UPTIME_ALERT_EMAIL (or ENQUIRY_NOTIFY_EMAIL) through Resend.
 */
import { v } from "convex/values";
import { httpAction, internalAction, internalMutation, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { adminIdentity, logActivity } from "./lib";
import { emailConfigured, emailLayout, escapeHtml, sendEmail, siteUrl } from "./email";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/* ------------------------------------------------------------------ */
/* Reported errors                                                     */
/* ------------------------------------------------------------------ */

function clip(value: unknown, max: number) {
  return typeof value === "string" ? value.replace(/\u0000/g, "").trim().slice(0, max) : undefined;
}

/** Stores a problem, or adds to the count when the same one was seen before. */
export const recordError = internalMutation({
  args: {
    path: v.string(),
    message: v.string(),
    source: v.string(),
    stack: v.optional(v.string()),
    digest: v.optional(v.string()),
    userAgent: v.optional(v.string()),
  },
  handler: async (ctx, input) => {
    const now = Date.now();
    const path = clip(input.path, 200) || "/";
    const message = clip(input.message, 300) || "Unknown error";
    const source = clip(input.source, 40) || "browser";
    const stack = clip(input.stack, 1500);
    const digest = clip(input.digest, 80);
    const userAgent = clip(input.userAgent, 200);
    const recent = await ctx.db.query("errorLog").withIndex("by_last_at").order("desc").take(150);
    const same = recent.find((row) => row.status === "New" && row.path === path && row.message === message && row.source === source);
    if (same) {
      await ctx.db.patch(same._id, {
        count: same.count + 1,
        lastAt: now,
        stack: stack || same.stack,
        digest: digest || same.digest,
        userAgent: userAgent || same.userAgent,
      });
      return;
    }
    const lastHour = await ctx.db.query("errorLog").withIndex("by_last_at", (q) => q.gte("lastAt", now - HOUR_MS)).take(61);
    if (lastHour.length >= 60) return;
    await ctx.db.insert("errorLog", { path, message, source, stack, digest, userAgent, count: 1, firstAt: now, lastAt: now, status: "New" });
    const all = await ctx.db.query("errorLog").withIndex("by_last_at").order("desc").take(301);
    if (all.length > 300) {
      for (const row of all.slice(300).reverse()) await ctx.db.delete(row._id);
    }
  },
});

/** Public endpoint for the website's error pages: POST /errors/report. */
export const reportErrorHttp = httpAction(async (ctx, request) => {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const text = (await request.text()).slice(0, 6000);
  let body: Record<string, unknown>;
  try {
    const parsed = JSON.parse(text) as unknown;
    if (!parsed || typeof parsed !== "object") return new Response("Bad request", { status: 400 });
    body = parsed as Record<string, unknown>;
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  await ctx.runMutation(internal.system.recordError, {
    path: typeof body.path === "string" ? body.path : "/",
    message: typeof body.message === "string" ? body.message : "Unknown error",
    source: typeof body.source === "string" ? body.source : "browser",
    stack: typeof body.stack === "string" ? body.stack : undefined,
    digest: typeof body.digest === "string" ? body.digest : undefined,
    userAgent: typeof body.userAgent === "string" ? body.userAgent : undefined,
  });
  return new Response("ok", { status: 200, headers: { "Content-Type": "text/plain" } });
});

export const listErrors = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const rows = await ctx.db.query("errorLog").withIndex("by_last_at").order("desc").take(150);
    const now = Date.now();
    return {
      rows,
      open: rows.filter((row) => row.status === "New").length,
      solved: rows.filter((row) => row.status === "Solved").length,
      lastDay: rows.filter((row) => row.lastAt >= now - DAY_MS).reduce((sum, row) => sum + row.count, 0),
    };
  },
});

export const solveError = mutation({
  args: { id: v.id("errorLog"), solved: v.boolean() },
  handler: async (ctx, { id, solved }) => {
    const identity = await adminIdentity(ctx, "Editor");
    const row = await ctx.db.get(id);
    if (!row) return;
    await ctx.db.patch(id, {
      status: solved ? "Solved" : "New",
      resolvedBy: solved ? identity.email : undefined,
      resolvedAt: solved ? Date.now() : undefined,
    });
    await logActivity(ctx, identity.email, solved ? "Marked solved" : "Reopened", "Site error", row.message.slice(0, 80), row.path);
  },
});

export const clearSolvedErrors = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await adminIdentity(ctx, "Owner");
    const rows = await ctx.db.query("errorLog").withIndex("by_last_at").order("desc").take(300);
    let removed = 0;
    for (const row of rows) {
      if (row.status === "Solved") {
        await ctx.db.delete(row._id);
        removed += 1;
      }
    }
    if (removed) await logActivity(ctx, identity.email, "Cleared solved errors", "Site error", `${removed} removed`);
    return removed;
  },
});

/* ------------------------------------------------------------------ */
/* Uptime check                                                        */
/* ------------------------------------------------------------------ */

async function pingSite() {
  const site = siteUrl();
  if (!site) return null;
  const started = Date.now();
  try {
    const response = await fetch(site, { method: "GET", cache: "no-store", signal: AbortSignal.timeout(10_000) });
    return { ok: response.ok, status: response.status, ms: Date.now() - started, error: response.ok ? undefined : `The homepage answered with status ${response.status}.` };
  } catch (error) {
    return { ok: false, status: undefined, ms: Date.now() - started, error: error instanceof Error ? error.name === "TimeoutError" ? "The website did not answer within 10 seconds." : error.message.slice(0, 200) : "The website could not be reached." };
  }
}

export const recordUptime = internalMutation({
  args: { ok: v.boolean(), status: v.optional(v.number()), ms: v.number(), error: v.optional(v.string()) },
  handler: async (ctx, { ok, status, ms, error }) => {
    const now = Date.now();
    await ctx.db.insert("uptimeChecks", { at: now, ok, status, ms, error: error?.slice(0, 200) });
    const cutoff = now - 30 * DAY_MS;
    for (const old of await ctx.db.query("uptimeChecks").withIndex("by_at", (q) => q.lt("at", cutoff)).take(200)) await ctx.db.delete(old._id);
    const state = await ctx.db.query("uptimeState").withIndex("by_key", (q) => q.eq("key", "main")).first();
    const site = siteUrl();
    if (!state) {
      await ctx.db.insert("uptimeState", { key: "main", up: ok, since: now, lastStatus: status, lastMs: ms, lastCheckedAt: now, lastAlertAt: ok || !site || !emailConfigured() ? undefined : now });
      if (!ok && site && emailConfigured()) await ctx.scheduler.runAfter(0, internal.system.sendUptimeAlert, { up: false, site, status, error });
      return;
    }
    const changed = state.up !== ok;
    await ctx.db.patch(state._id, {
      up: ok,
      since: changed ? now : state.since,
      lastStatus: status,
      lastMs: ms,
      lastCheckedAt: now,
      ...(changed && site && emailConfigured() ? { lastAlertAt: now } : {}),
    });
    if (changed && site && emailConfigured()) await ctx.scheduler.runAfter(0, internal.system.sendUptimeAlert, { up: ok, site, status, error });
  },
});

/** Runs every five minutes from the scheduler. Also used by “Check now”. */
export const runUptimeCheck = internalAction({
  args: {},
  handler: async (ctx) => {
    const result = await pingSite();
    if (!result) return;
    await ctx.runMutation(internal.system.recordUptime, result);
  },
});

export const checkNow = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await adminIdentity(ctx, "Editor");
    if (!siteUrl()) throw new Error("Set SITE_URL on Convex so the website's address is known.");
    await ctx.scheduler.runAfter(0, internal.system.runUptimeCheck, {});
    await logActivity(ctx, identity.email, "Checked", "Site health", "Manual check");
  },
});

export const sendUptimeAlert = internalAction({
  args: { up: v.boolean(), site: v.string(), status: v.optional(v.number()), error: v.optional(v.string()) },
  handler: async (ctx, { up, site, status, error }) => {
    const to = process.env.UPTIME_ALERT_EMAIL || process.env.ENQUIRY_NOTIFY_EMAIL;
    if (!to || !emailConfigured()) return;
    const checked = new Intl.DateTimeFormat("en-KE", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Nairobi" }).format(Date.now());
    const subject = up ? "The website is back online" : "Alert: the website is down";
    const body = up
      ? `<h1 style="font-size:22px;margin:0 0 12px">The website is back online</h1><p style="margin:0 0 12px">${escapeHtml(site)} answered normally at ${escapeHtml(checked)} (Nairobi time).</p><p style="margin:0"><a href="${escapeHtml(site)}/admin?s=health" style="color:#1f3954">Open site health in the CMS</a></p>`
      : `<h1 style="font-size:22px;margin:0 0 12px">The website did not answer</h1><p style="margin:0 0 12px">The regular check could not load ${escapeHtml(site)} at ${escapeHtml(checked)} (Nairobi time).</p><p style="margin:0 0 12px"><strong>What the check saw:</strong> ${escapeHtml(error || (status ? `status ${status}` : "no answer"))}</p><p style="margin:0"><a href="${escapeHtml(site)}/admin?s=health" style="color:#1f3954">Open site health in the CMS</a></p>`;
    const sent = await sendEmail({ to: [to], subject, html: emailLayout(body) });
    await ctx.runMutation(internal.emailLog.log, { to, subject, kind: "Uptime alert", status: sent.sent ? "sent" : "failed", error: sent.sent ? undefined : sent.reason });
  },
});

export const uptimeSummary = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const state = await ctx.db.query("uptimeState").withIndex("by_key", (q) => q.eq("key", "main")).first();
    const checks = await ctx.db.query("uptimeChecks").withIndex("by_at").order("desc").take(60);
    const since = Date.now() - DAY_MS;
    const recent = await ctx.db.query("uptimeChecks").withIndex("by_at", (q) => q.gte("at", since)).take(400);
    const upCount = recent.filter((row) => row.ok).length;
    return {
      siteUrl: siteUrl() || null,
      alertEmailSet: Boolean(process.env.UPTIME_ALERT_EMAIL || process.env.ENQUIRY_NOTIFY_EMAIL),
      emailConfigured: emailConfigured(),
      state: state ?? null,
      checks: checks.map((row) => ({ at: row.at, ok: row.ok, status: row.status ?? null, ms: row.ms, error: row.error ?? null })),
      availability: recent.length ? upCount / recent.length : null,
      averageMs: recent.length ? Math.round(recent.reduce((sum, row) => sum + row.ms, 0) / recent.length) : null,
      samplesToday: recent.length,
    };
  },
});

