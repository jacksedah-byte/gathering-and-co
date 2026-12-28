/**
 * One-time content updates applied to the live CMS. Each runs once (recorded in `counters`),
 * saves a revision of everything it changes first, and is logged in Activity, so any change
 * can be restored from the CMS.
 */
import { internalMutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import { logActivity, scheduleRevalidate } from "./lib";
import { EXPERIENCE_CREDITS, FOUNDER_STORY, HOME_HERO, HOME_PEOPLE, HOME_PROMISE, HOME_WORK } from "./positioning";

const ACTOR = "Website update";

async function once(ctx: MutationCtx, key: string, run: () => Promise<void>) {
  const marker = await ctx.db.query("counters").withIndex("by_key", (q) => q.eq("key", key)).first();
  if (marker) return false;
  await run();
  await ctx.db.insert("counters", { key, count: 1 });
  return true;
}

/** Updates a collection entry's data (live and any pending edit), keeping a revision. */
async function patchEntry(ctx: MutationCtx, collection: string, slug: string, data: Record<string, unknown>) {
  const entry = await ctx.db.query("entries").withIndex("by_collection_slug", (q) => q.eq("collection", collection).eq("slug", slug)).first();
  if (!entry || entry.deletedAt) return false;
  await ctx.db.insert("entryRevisions", { entryId: entry._id, title: entry.title, slug: entry.slug, status: entry.status, data: entry.data, savedAt: Date.now(), savedBy: ACTOR });
  await ctx.db.patch(entry._id, {
    data: { ...(entry.data ?? {}), ...data },
    ...(entry.pending ? { pending: { ...entry.pending, data: { ...(entry.pending.data ?? {}), ...data } } } : {}),
    updatedAt: Date.now(),
  } as never);
  return true;
}

const OLD_EMAIL = "info@thegatheringandco.online";
const NEW_EMAIL = "hello@thegatheringandco.online";

/** Replaces the old general address in every saved value of a table. */
async function replaceEmailIn(ctx: MutationCtx, table: "siteSettings" | "cmsRecords" | "entries" | "forms" | "cmsDesign" | "partnerSettings" | "replyTemplates" | "cmsSettings") {
  let changed = 0;
  for (const doc of await ctx.db.query(table).collect()) {
    const { _id, _creationTime, ...rest } = doc as unknown as Record<string, unknown> & { _id: never; _creationTime: number };
    void _creationTime;
    const text = JSON.stringify(rest);
    if (!text.includes(OLD_EMAIL)) continue;
    await ctx.db.patch(_id, JSON.parse(text.split(OLD_EMAIL).join(NEW_EMAIL)));
    changed++;
  }
  return changed;
}

/** The registered business behind the brand, from the Business Name Registration Certificate (28 December 2026). */
const REGISTERED_TEXT: [string, string][] = [
  ['This website is run by The Gathering & Co. (“we”, “us”), based in Nairobi, Kenya.', 'This website is run by The Gathering & Co. (“we”, “us”), the brand name of Kusanyiko Events, a business name registered in Kenya under the Registration of Business Names Act (Cap. 499), No. BN-EOSBKW8Z, of P.O. Box 29721-00505, Ngong Road, Nairobi.'],
  ['This website is run by The Gathering & Co., based in Nairobi, Kenya.', 'This website is run by The Gathering & Co., the brand name of Kusanyiko Events, a business name registered in Kenya under the Registration of Business Names Act (Cap. 499), No. BN-EOSBKW8Z, of P.O. Box 29721-00505, Ngong Road, Nairobi.'],
];
const OLD_FOOTER = '© 2026 The Gathering & Co.';
const NEW_FOOTER = '© 2026 The Gathering & Co. · A trading name of Kusanyiko Events (BN-EOSBKW8Z)';

export const apply = internalMutation({
  args: {},
  handler: async (ctx) => {
    await once(ctx, "content-update:2026-12-29:registered-business-name", async () => {
      let pages = 0;
      for (const slug of ["privacy-policy", "terms-and-conditions"]) {
        const entry = await ctx.db.query("entries").withIndex("by_collection_slug", (q) => q.eq("collection", "sections").eq("slug", slug)).first();
        const body = typeof entry?.data?.body === "string" ? (entry.data.body as string) : "";
        let next = body;
        for (const [from, to] of REGISTERED_TEXT) next = next.split(from).join(to);
        if (entry && next !== body && (await patchEntry(ctx, "sections", slug, { body: next }))) pages++;
      }
      // Footer line, only where it still reads as originally set.
      const design = await ctx.db.query("cmsDesign").withIndex("by_key", (q) => q.eq("key", "global")).first();
      let footer = false;
      if (design && design.settings.footerCopyright === OLD_FOOTER) {
        await ctx.db.patch(design._id, { settings: { ...design.settings, footerCopyright: NEW_FOOTER }, updatedAt: Date.now(), updatedBy: ACTOR });
        footer = true;
      }
      await logActivity(ctx, ACTOR, "Updated", "Website", "Registered business name", `Kusanyiko Events (BN-EOSBKW8Z) added to ${pages} legal page(s)${footer ? " and the footer" : ""}`);
      await scheduleRevalidate(ctx, ["design", "site", "collection:sections", "collection:*"]);
    });
    await once(ctx, "content-update:2026-11-26:hello-email", async () => {
      let changed = 0;
      for (const table of ["siteSettings", "cmsRecords", "entries", "forms", "cmsDesign", "partnerSettings", "replyTemplates", "cmsSettings"] as const) changed += await replaceEmailIn(ctx, table);
      await logActivity(ctx, ACTOR, "Updated", "Website", "General email address", `info@ changed to hello@ in ${changed} saved item(s)`);
      await scheduleRevalidate(ctx, ["site", "design", "pages", "forms", "partners", "collection:*"]);
    });
    await once(ctx, "content-update:2026-11-24:new-company-positioning", async () => {
      // Homepage hero: say what we do and for whom.
      const home = await ctx.db.query("cmsRecords").withIndex("by_slug", (q) => q.eq("slug", "home")).first();
      if (home && !home.deletedAt) {
        await ctx.db.insert("revisions", { recordId: home.recordId, title: home.title, status: home.status, content: home.content, savedAt: Date.now(), savedBy: ACTOR });
        await ctx.db.patch(home._id, { content: { ...home.content, ...HOME_HERO }, updatedAt: Date.now(), updatedBy: ACTOR, updated: "Just now" });
      }
      // Homepage sections and the founder's note (if they are already in the CMS; otherwise the new built-in wording shows).
      await patchEntry(ctx, "sections", "home-work", HOME_WORK);
      await patchEntry(ctx, "sections", "home-people", HOME_PEOPLE);
      await patchEntry(ctx, "sections", "home-promise", HOME_PROMISE);
      await patchEntry(ctx, "sections", "founder-story", FOUNDER_STORY);
      // Say plainly what our part was in each experience.
      for (const [slug, credit] of Object.entries(EXPERIENCE_CREDITS)) await patchEntry(ctx, "experiences", slug, credit);
      await logActivity(ctx, ACTOR, "Updated", "Website", "New-company positioning", "Homepage hero, homepage sections, experience credits and the founder's note");
      await scheduleRevalidate(ctx, ["pages", "page:home", "collection:sections", "collection:experiences", "collection:*"]);
    });
  },
});
