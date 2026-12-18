/**
 * What the website does with messages from GatherOS and the Knowledge Hub. Everything they send
 * arrives as a draft for a CMS owner to check and publish; nothing goes live on its own.
 */
import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";

const str = (x: unknown) => (typeof x === "string" ? x.trim() : "");
const slugOf = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80) || "draft";
const BY = "GatherOS";

export const handle = internalMutation({
  args: { from: v.string(), type: v.string(), payload: v.any() },
  handler: async (ctx, { type, payload }) => {
    const p = (payload ?? {}) as Record<string, unknown>;
    const now = Date.now();
    if (type === "event.upserted") {
      const title = str(p.title);
      if (!title) return;
      const all = await ctx.db.query("entries").withIndex("by_collection_order", (q) => q.eq("collection", "events")).collect();
      const existing = all.find((e) => !e.deletedAt && ((p.code && (e.data as Record<string, unknown>)?.gatherosCode === str(p.code)) || e.title.toLowerCase() === title.toLowerCase()));
      const data = { startsAt: Number(p.startDate) || undefined, endsAt: Number(p.endDate) || undefined, venue: str(p.venue) || undefined, city: str(p.location) || undefined, summary: str(p.theme) || undefined, description: str(p.description) || undefined, gatherosCode: str(p.code) || undefined };
      if (existing) {
        // A live event is never changed directly: the update waits for an owner as pending changes.
        if (existing.status === "Published") await ctx.db.patch(existing._id, { pending: { title, data: { ...(existing.data as object), ...data }, submittedBy: BY, submittedAt: now }, updatedAt: now });
        else await ctx.db.patch(existing._id, { title, data: { ...(existing.data as object), ...data }, updatedAt: now, updatedBy: BY });
        return;
      }
      let slug = slugOf(title);
      if (all.some((e) => e.slug === slug)) slug = `${slug}-${now.toString(36).slice(-4)}`;
      await ctx.db.insert("entries", { collection: "events", slug, title, status: "Draft", order: all.length, data, createdAt: now, createdBy: BY, updatedAt: now, updatedBy: BY });
      return;
    }
    if (type === "event.metrics") {
      const code = str(p.code);
      if (!code) return;
      const num = (value: unknown) => (Number.isFinite(Number(value)) ? Math.max(0, Math.round(Number(value))) : 0);
      const value = {
        code,
        title: str(p.title) || undefined,
        startsAt: Number(p.startDate) || undefined,
        capacity: p.capacity === undefined || p.capacity === null || p.capacity === "" ? undefined : num(p.capacity),
        confirmed: num(p.confirmed),
        waitlisted: num(p.waitlisted),
        checkedIn: num(p.checkedIn),
        ticketsSold: num(p.ticketsSold),
        registrationOpen: typeof p.registrationOpen === "boolean" ? p.registrationOpen : undefined,
        updatedAt: now,
      };
      const existing = await ctx.db.query("eventLive").withIndex("by_code", (q) => q.eq("code", code)).first();
      if (existing) await ctx.db.patch(existing._id, value);
      else await ctx.db.insert("eventLive", value);
      return;
    }
    if (type === "event.recap" || type === "event.programme") {
      const code = str(p.code);
      const title = str(p.title);
      if (!code && !title) return;
      const all = await ctx.db.query("entries").withIndex("by_collection_order", (q) => q.eq("collection", "events")).collect();
      const existing = all.find((e) => !e.deletedAt && ((code && str((e.data as Record<string, unknown>)?.gatherosCode) === code) || (title && e.title.toLowerCase() === title.toLowerCase())));
      if (!existing) return;
      let patch: Record<string, unknown>;
      if (type === "event.recap") {
        patch = {
          recapOutcome: str(p.outcome) || str(p.outcomeLine) || undefined,
          recapAttendance: p.attendance !== undefined ? String(p.attendance) : undefined,
          recapCountries: p.countries !== undefined ? String(p.countries) : undefined,
          recapVideoUrl: str(p.videoUrl) || undefined,
          recapText: str(p.recapText) || str(p.report) || undefined,
        };
      } else {
        const rows = Array.isArray(p.programme) ? p.programme : [];
        const programme = rows
          .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === "object")
          .map((row) => ({ time: str(row.time), title: str(row.title), details: str(row.details) || str(row.description) }))
          .filter((row) => row.title);
        if (!programme.length) return;
        patch = { programme };
      }
      const merged = { ...(existing.data as object), ...patch };
      if (existing.status === "Published") await ctx.db.patch(existing._id, { pending: { title: existing.title, data: merged, submittedBy: BY, submittedAt: now }, updatedAt: now });
      else await ctx.db.patch(existing._id, { data: merged, updatedAt: now, updatedBy: BY });
      return;
    }
    if (type === "case-study.draft") {
      const title = str(p.name);
      if (!title) return;
      const all = await ctx.db.query("entries").withIndex("by_collection_order", (q) => q.eq("collection", "experiences")).collect();
      if (all.some((e) => !e.deletedAt && e.title.toLowerCase() === title.toLowerCase())) return;
      let slug = slugOf(title);
      if (all.some((e) => e.slug === slug)) slug = `${slug}-${now.toString(36).slice(-4)}`;
      await ctx.db.insert("entries", { collection: "experiences", slug, title, status: "Draft", order: all.length, data: { description: str(p.summary) || undefined, brief: str(p.objectives) || undefined, date: new Date(Number(p.completedAt) || now).getFullYear().toString() }, createdAt: now, createdBy: BY, updatedAt: now, updatedBy: BY });
    }
  },
});

export const answer = internalQuery({
  args: { from: v.string(), type: v.string(), payload: v.any() },
  handler: async () => null,
});
