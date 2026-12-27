/**
 * CMS workbench: the content calendar, the editorial board, saved page sections, and find and replace
 * across pages and collections.
 */
import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { adminIdentity, logActivity, scheduleRevalidate } from "./lib";
import { pageBlock } from "./schema";

const str = (x: unknown) => (typeof x === "string" ? x : "");

/** Nairobi-time "YYYY-MM-DD" or "YYYY-MM-DDTHH:MM" to a timestamp. */
function when(raw: unknown): number | null {
  const s = str(raw).trim();
  if (!s) return null;
  const iso = /[zZ]|[+-]\d{2}:\d{2}$/.test(s) ? s : /T\d{2}:\d{2}$/.test(s) ? `${s}:00+03:00` : /^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T09:00:00+03:00` : s;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : null;
}

type CalItem = { at: number; end?: number; kind: string; title: string; detail?: string; section: string; ref?: string };

export const calendar = query({
  args: { from: v.number(), to: v.number() },
  handler: async (ctx, { from, to }) => {
    await adminIdentity(ctx);
    const out: CalItem[] = [];
    const inRange = (t: number | null, end?: number | null) => t !== null && (t <= to) && ((end ?? t) >= from);
    const entries = await ctx.db.query("entries").withIndex("by_deleted_at", (q) => q.eq("deletedAt", undefined)).take(3000);
    for (const e of entries) {
      const data = (e.data ?? {}) as Record<string, unknown>;
      if (e.collection === "events") {
        const t = when(data.startsAt), end = when(data.endsAt);
        if (inRange(t, end)) out.push({ at: t!, end: end ?? undefined, kind: "event", title: e.title, detail: [str(data.venue), e.status].filter(Boolean).join(" · "), section: "events", ref: e._id });
      }
      if (e.collection === "opportunities") {
        const t = when(data.deadline);
        if (inRange(t)) out.push({ at: t!, kind: "deadline", title: `Applications close: ${e.title}`, section: "opportunities", ref: e._id });
      }
      if (e.publishAt && inRange(e.publishAt) && e.status !== "Published") out.push({ at: e.publishAt, kind: "publish", title: `Goes live: ${e.title}`, detail: e.collection, section: e.collection, ref: e._id });
      if (e.unpublishAt && inRange(e.unpublishAt)) out.push({ at: e.unpublishAt, kind: "unpublish", title: `Comes down: ${e.title}`, detail: e.collection, section: e.collection, ref: e._id });
      if (e.collection === "insights" && e.publishedAt && inRange(e.publishedAt)) out.push({ at: e.publishedAt, kind: "published", title: `Published: ${e.title}`, section: "insights", ref: e._id });
    }
    const campaigns = await ctx.db.query("campaigns").withIndex("by_updated_at").order("desc").take(300);
    for (const c of campaigns) {
      const t = c.sentAt ?? c.scheduledAt ?? null;
      if (inRange(t)) out.push({ at: t!, kind: "newsletter", title: `${c.status === "Sent" ? "Newsletter sent" : "Newsletter"}: ${c.subject}`, section: "newsletter" });
    }
    const site = await ctx.db.query("siteSettings").withIndex("by_key", (q) => q.eq("key", "global")).first();
    const x = site?.extras;
    for (const sn of x?.seasons ?? []) {
      const t = when(sn.start), end = when(sn.end);
      if (sn.enabled && inRange(t, end)) out.push({ at: t!, end: end ?? undefined, kind: "season", title: `Season: ${sn.name}`, section: "settings" });
    }
    if (x?.popupEnabled) {
      const t = when(x.popupStart), end = when(x.popupEnd);
      if (inRange(t, end)) out.push({ at: t!, end: end ?? undefined, kind: "popup", title: `Pop-up: ${x.popupTitle || "Untitled"}`, section: "settings" });
    }
    if (site?.announcementEnabled) {
      const t = when(x?.announcementStart), end = when(x?.announcementEnd);
      if (inRange(t, end)) out.push({ at: t!, end: end ?? undefined, kind: "announcement", title: `Announcement: ${site.announcementText.slice(0, 60)}`, section: "settings" });
    }
    const tasks = await ctx.db.query("cmsTasks").take(500);
    for (const k of tasks) {
      const t = when(k.dueDate);
      if (k.status !== "Done" && inRange(t)) out.push({ at: t!, kind: "task", title: `Due: ${k.title}`, detail: k.assignee, section: "board", ref: k._id });
    }
    return out.sort((a, b) => a.at - b.at).slice(0, 800);
  },
});

/* ---------------- editorial board ---------------- */

const taskStatus = v.union(v.literal("To do"), v.literal("In progress"), v.literal("Review"), v.literal("Done"));
const taskPriority = v.union(v.literal("Low"), v.literal("Normal"), v.literal("High"));

export const listTasks = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const rows = await ctx.db.query("cmsTasks").take(1000);
    return rows.sort((a, b) => a.order - b.order);
  },
});

export const saveTask = mutation({
  args: {
    id: v.optional(v.id("cmsTasks")),
    title: v.string(),
    notes: v.optional(v.string()),
    status: taskStatus,
    priority: taskPriority,
    assignee: v.optional(v.string()),
    dueDate: v.optional(v.string()),
    link: v.optional(v.string()),
    order: v.optional(v.number()),
  },
  handler: async (ctx, a) => {
    const me = await adminIdentity(ctx, "Editor");
    const title = a.title.trim().slice(0, 160);
    if (!title) throw new Error("Give the task a title.");
    const now = Date.now();
    const values = {
      title,
      notes: a.notes?.trim().slice(0, 3000) || undefined,
      status: a.status,
      priority: a.priority,
      assignee: a.assignee?.trim().toLowerCase().slice(0, 160) || undefined,
      dueDate: a.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(a.dueDate) ? a.dueDate : undefined,
      link: a.link?.trim().slice(0, 300) || undefined,
      updatedAt: now,
      updatedBy: me.email,
    };
    if (a.id) {
      const existing = await ctx.db.get(a.id);
      if (!existing) throw new Error("That task no longer exists.");
      await ctx.db.patch(a.id, { ...values, ...(a.order !== undefined ? { order: a.order } : {}) });
      if (existing.status !== a.status) await logActivity(ctx, me.email, "task.moved", "board", title, `${existing.status} → ${a.status}`);
      return a.id;
    }
    const id = await ctx.db.insert("cmsTasks", { ...values, order: a.order ?? now, createdAt: now, createdBy: me.email });
    await logActivity(ctx, me.email, "task.created", "board", title);
    return id;
  },
});

export const deleteTask = mutation({
  args: { id: v.id("cmsTasks") },
  handler: async (ctx, { id }) => {
    const me = await adminIdentity(ctx, "Editor");
    const t = await ctx.db.get(id);
    if (!t) return;
    await ctx.db.delete(id);
    await logActivity(ctx, me.email, "task.deleted", "board", t.title);
  },
});

/* ---------------- saved sections ---------------- */

export const listSavedSections = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    return ctx.db.query("savedSections").withIndex("by_created_at").order("desc").take(200);
  },
});

export const saveSection = mutation({
  args: { name: v.string(), block: pageBlock },
  handler: async (ctx, { name, block }) => {
    const me = await adminIdentity(ctx, "Editor", "pages");
    const clean = name.trim().slice(0, 80) || block.title || block.type;
    const id = await ctx.db.insert("savedSections", { name: clean, block, createdAt: Date.now(), createdBy: me.email });
    await logActivity(ctx, me.email, "section.saved", "pages", clean);
    return id;
  },
});

export const deleteSavedSection = mutation({
  args: { id: v.id("savedSections") },
  handler: async (ctx, { id }) => {
    const me = await adminIdentity(ctx, "Editor", "pages");
    const row = await ctx.db.get(id);
    if (row) { await ctx.db.delete(id); await logActivity(ctx, me.email, "section.deleted", "pages", row.name); }
  },
});

/* ---------------- find and replace ---------------- */

function escapeRe(s: string) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

function walk(value: unknown, path: string, visit: (text: string, path: string) => string | void): unknown {
  if (typeof value === "string") { const r = visit(value, path); return typeof r === "string" ? r : value; }
  if (Array.isArray(value)) return value.map((v2, i) => walk(v2, `${path}[${i}]`, visit));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v2] of Object.entries(value as Record<string, unknown>)) {
      // Never touch file references, links' protocol, ids or slugs.
      if (/^(id|slug|_id|photo|image|coverImage|socialImage|file|logo|videoUrl)$/.test(k)) { out[k] = v2; continue; }
      out[k] = walk(v2, path ? `${path}.${k}` : k, visit);
    }
    return out;
  }
  return value;
}

type Hit = { kind: "entry" | "page"; id: string; title: string; where: string; field: string; snippet: string; count: number };

function snippetOf(text: string, idx: number, len: number) {
  const start = Math.max(0, idx - 50);
  return `${start > 0 ? "…" : ""}${text.slice(start, idx + len + 50)}${idx + len + 50 < text.length ? "…" : ""}`;
}

export const findText = query({
  args: { text: v.string(), matchCase: v.optional(v.boolean()) },
  handler: async (ctx, { text, matchCase }) => {
    await adminIdentity(ctx, "Editor");
    const needle = text.trim();
    if (needle.length < 2) return { hits: [] as Hit[], total: 0 };
    const re = new RegExp(escapeRe(needle), matchCase ? "g" : "gi");
    const hits: Hit[] = [];
    let total = 0;
    const scan = (kind: Hit["kind"], id: string, title: string, where: string, value: unknown) => {
      walk(value, "", (s, path) => {
        const m = s.match(re);
        if (!m) return;
        total += m.length;
        if (hits.length < 400) hits.push({ kind, id, title, where, field: path || "title", snippet: snippetOf(s, s.search(re), needle.length), count: m.length });
      });
    };
    const entries = await ctx.db.query("entries").withIndex("by_deleted_at", (q) => q.eq("deletedAt", undefined)).take(3000);
    for (const e of entries) scan("entry", e._id, e.title, e.collection, { title: e.title, ...(e.data as object) });
    const pages = await ctx.db.query("cmsRecords").take(500);
    for (const pg of pages) if (!pg.deletedAt) scan("page", pg._id, pg.title, `page ${pg.slug ?? pg.recordId}`, { title: pg.title, ...pg.content });
    return { hits, total };
  },
});

export const replaceText = mutation({
  args: {
    text: v.string(),
    replacement: v.string(),
    matchCase: v.optional(v.boolean()),
    targets: v.array(v.object({ kind: v.union(v.literal("entry"), v.literal("page")), id: v.string() })),
  },
  handler: async (ctx, { text, replacement, matchCase, targets }) => {
    const me = await adminIdentity(ctx, "Owner");
    const needle = text.trim();
    if (needle.length < 2) throw new Error("Search for at least two characters.");
    if (targets.length > 300) throw new Error("Replace in at most 300 items at a time.");
    const re = new RegExp(escapeRe(needle), matchCase ? "g" : "gi");
    const rep = replacement.slice(0, 2000);
    let changed = 0;
    const tags = new Set<string>();
    for (const t of targets) {
      if (t.kind === "entry") {
        const e = (await ctx.db.get(t.id as Doc<"entries">["_id"])) as Doc<"entries"> | null;
        if (!e || e.deletedAt) continue;
        const data = walk(e.data, "", (s) => s.replace(re, rep));
        const title = e.title.replace(re, rep);
        if (JSON.stringify(data) === JSON.stringify(e.data) && title === e.title) continue;
        await ctx.db.insert("entryRevisions", { entryId: e._id, title: e.title, slug: e.slug, status: e.status, data: e.data, savedAt: Date.now(), savedBy: me.email });
        await ctx.db.patch(e._id, { data, title, updatedAt: Date.now(), updatedBy: me.email });
        tags.add(`collection:${e.collection}`); tags.add(`entry:${e.collection}:${e.slug}`); tags.add("collection:*");
        changed++;
      } else {
        const pg = (await ctx.db.get(t.id as Doc<"cmsRecords">["_id"])) as Doc<"cmsRecords"> | null;
        if (!pg || pg.deletedAt) continue;
        const content = walk(pg.content, "", (s) => s.replace(re, rep)) as Doc<"cmsRecords">["content"];
        const title = pg.title.replace(re, rep);
        if (JSON.stringify(content) === JSON.stringify(pg.content) && title === pg.title) continue;
        await ctx.db.patch(pg._id, { content, title, updatedAt: Date.now(), updatedBy: me.email });
        tags.add("pages"); tags.add(`page:${pg.slug ?? pg.recordId}`);
        changed++;
      }
    }
    if (changed) {
      await logActivity(ctx, me.email, "content.replaced", "content", `Replaced “${needle.slice(0, 40)}”`, `${changed} item(s)`);
      await scheduleRevalidate(ctx, [...tags]);
    }
    return { changed };
  },
});
