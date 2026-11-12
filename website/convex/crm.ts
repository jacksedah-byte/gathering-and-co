import { v } from "convex/values";
import { internalAction, internalMutation, mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { DEFAULT_CONTACT_EMAIL, DEFAULT_PARTNERSHIPS_EMAIL } from "./siteDefaults";
import type { Doc, Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { applicationStage, enquiryStage } from "./schema";
import { adminIdentity, cleanText, EMAIL_PATTERN, logActivity } from "./lib";
import { emailConfigured, emailLayout, sendEmail, textToHtml } from "./email";

type Stage = NonNullable<Doc<"enquiries">["stage"]>;

const STATUS_FOR_STAGE: Record<Stage, Doc<"enquiries">["status"]> = {
  New: "New",
  Contacted: "In progress",
  "Meeting booked": "In progress",
  "Proposal sent": "In progress",
  Won: "Closed",
  Lost: "Closed",
  "Not a fit": "Closed",
};

/** Applications are reviewed under their own CMS permission area. */
const areaFor = (row: Doc<"enquiries">) => (row.kind === "application" ? "applications" : "enquiries");

async function addTimeline(ctx: MutationCtx, enquiryId: Id<"enquiries">, kind: Doc<"enquiryNotes">["kind"], body: string, author: string) {
  const now = Date.now();
  await ctx.db.insert("enquiryNotes", { enquiryId, kind, body: body.slice(0, 5000), author, createdAt: now });
  await ctx.db.patch(enquiryId, { lastActivityAt: now });
}

export const status = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    return { emailConfigured: emailConfigured() };
  },
});

export const timeline = query({
  args: { id: v.id("enquiries") },
  handler: async (ctx, { id }) => {
    await adminIdentity(ctx);
    return await ctx.db.query("enquiryNotes").withIndex("by_enquiry", (q) => q.eq("enquiryId", id)).order("desc").take(200);
  },
});

export const updateEnquiry = mutation({
  args: {
    id: v.id("enquiries"),
    stage: v.optional(enquiryStage),
    reviewStage: v.optional(applicationStage),
    rating: v.optional(v.union(v.number(), v.null())),
    ownerEmail: v.optional(v.union(v.string(), v.null())),
    followUpAt: v.optional(v.union(v.number(), v.null())),
    tags: v.optional(v.array(v.string())),
    estimatedValue: v.optional(v.union(v.number(), v.null())),
  },
  handler: async (ctx, { id, stage, reviewStage, rating, ownerEmail, followUpAt, tags, estimatedValue }) => {
    const enquiry = await ctx.db.get(id);
    if (!enquiry) throw new Error("This enquiry no longer exists.");
    const identity = await adminIdentity(ctx, "Editor", areaFor(enquiry));
    const patch: Partial<Doc<"enquiries">> = {};
    const changes: string[] = [];
    const currentStage = enquiry.stage ?? (enquiry.status === "Closed" ? "Won" : enquiry.status === "In progress" ? "Contacted" : "New");
    if (stage && stage !== currentStage) {
      patch.stage = stage;
      patch.status = STATUS_FOR_STAGE[stage];
      changes.push(`Stage: ${currentStage} → ${stage}`);
    }
    if (reviewStage && enquiry.kind === "application" && reviewStage !== (enquiry.reviewStage ?? "New")) {
      patch.reviewStage = reviewStage;
      patch.status = reviewStage === "New" ? "New" : ["Hired", "Not progressing", "Withdrawn"].includes(reviewStage) ? "Closed" : "In progress";
      changes.push(`Review stage: ${enquiry.reviewStage ?? "New"} → ${reviewStage}`);
    }
    if (rating !== undefined && enquiry.kind === "application") {
      const value = rating === null || !Number.isFinite(rating) ? undefined : Math.min(5, Math.max(1, Math.round(rating)));
      if (value !== enquiry.rating) {
        patch.rating = value;
        changes.push(value ? `Rating: ${value} out of 5` : "Rating cleared");
      }
    }
    if (ownerEmail !== undefined) {
      const owner = ownerEmail ? ownerEmail.trim().toLowerCase() : undefined;
      if (owner && !EMAIL_PATTERN.test(owner)) throw new Error("Choose a valid owner.");
      if (owner !== enquiry.ownerEmail) {
        patch.ownerEmail = owner;
        changes.push(owner ? `Owner: ${owner}` : "Owner removed");
      }
    }
    if (followUpAt !== undefined) {
      const value = followUpAt ?? undefined;
      if (value !== enquiry.followUpAt) {
        patch.followUpAt = value;
        changes.push(value ? `Follow-up set for ${new Date(value).toISOString().slice(0, 10)}` : "Follow-up cleared");
      }
    }
    if (tags) {
      const clean = [...new Set(tags.map((tag) => cleanText(tag, 30).toLowerCase()).filter(Boolean))].slice(0, 12);
      if (clean.join(",") !== (enquiry.tags ?? []).join(",")) {
        patch.tags = clean;
        changes.push(`Tags: ${clean.join(", ") || "none"}`);
      }
    }
    if (estimatedValue !== undefined) {
      const value = estimatedValue === null || !Number.isFinite(estimatedValue) ? undefined : Math.max(0, Math.round(estimatedValue));
      if (value !== enquiry.estimatedValue) {
        patch.estimatedValue = value;
        changes.push(value ? `Estimated value: KES ${value.toLocaleString("en-KE")}` : "Estimated value cleared");
      }
    }
    if (!changes.length) return;
    await ctx.db.patch(id, patch);
    await addTimeline(ctx, id, "change", changes.join(" · "), identity.email);
    if (patch.stage) await logActivity(ctx, identity.email, "Moved", "Enquiry", enquiry.name, `${currentStage} → ${patch.stage}`);
    if (patch.reviewStage) await logActivity(ctx, identity.email, "Moved", "Application", `${enquiry.name} · ${enquiry.opportunityTitle ?? enquiry.opportunity ?? ""}`, `${enquiry.reviewStage ?? "New"} → ${patch.reviewStage}`);
  },
});

export const addNote = mutation({
  args: { id: v.id("enquiries"), body: v.string() },
  handler: async (ctx, { id, body }) => {
    const enquiry = await ctx.db.get(id);
    if (!enquiry) throw new Error("This enquiry no longer exists.");
    const identity = await adminIdentity(ctx, "Editor", areaFor(enquiry));
    const text = cleanText(body, 5000);
    if (!text) throw new Error("Write a note first.");
    await addTimeline(ctx, id, "note", text, identity.email);
  },
});

export const deleteNote = mutation({
  args: { id: v.id("enquiryNotes") },
  handler: async (ctx, { id }) => {
    const note = await ctx.db.get(id);
    if (!note || note.kind !== "note") return;
    const enquiry = await ctx.db.get(note.enquiryId);
    const identity = await adminIdentity(ctx, "Editor", enquiry ? areaFor(enquiry) : "enquiries");
    if (note.author !== identity.email && identity.role !== "Owner") throw new Error("Only the author or an Owner can delete this note.");
    await ctx.db.delete(id);
  },
});

/* Reply templates ---------------------------------------------------- */

/** Templates are shared by Enquiries and Applications, so either area may manage them. */
async function templateEditor(ctx: MutationCtx) {
  const identity = await adminIdentity(ctx, "Editor");
  if (identity.sections && !identity.sections.includes("enquiries") && !identity.sections.includes("applications")) {
    throw new Error("Your account can't change this part of the CMS. Ask an Owner for access.");
  }
  return identity;
}

export const listTemplates = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    return (await ctx.db.query("replyTemplates").collect()).sort((a, b) => a.name.localeCompare(b.name));
  },
});

export const saveTemplate = mutation({
  args: { id: v.optional(v.id("replyTemplates")), name: v.string(), subject: v.string(), body: v.string() },
  handler: async (ctx, { id, name, subject, body }) => {
    const identity = await templateEditor(ctx);
    const value = { name: cleanText(name, 80), subject: cleanText(subject, 160), body: cleanText(body, 8000), updatedAt: Date.now(), updatedBy: identity.email };
    if (!value.name || !value.subject || !value.body) throw new Error("Give the template a name, subject and message.");
    if (id) await ctx.db.patch(id, value);
    else await ctx.db.insert("replyTemplates", value);
  },
});

export const deleteTemplate = mutation({
  args: { id: v.id("replyTemplates") },
  handler: async (ctx, { id }) => {
    await templateEditor(ctx);
    await ctx.db.delete(id);
  },
});

/* Replies sent from the CMS ------------------------------------------ */

async function teamInbox(ctx: QueryCtx, kind: Doc<"enquiries">["kind"]) {
  const site = await ctx.db.query("siteSettings").withIndex("by_key", (q) => q.eq("key", "global")).first();
  return kind === "partnership"
    ? site?.partnershipsEmail || DEFAULT_PARTNERSHIPS_EMAIL
    : site?.email || DEFAULT_CONTACT_EMAIL;
}

export const sendReply = mutation({
  args: { id: v.id("enquiries"), subject: v.string(), body: v.string() },
  handler: async (ctx, { id, subject, body }) => {
    const enquiry = await ctx.db.get(id);
    if (!enquiry) throw new Error("This enquiry no longer exists.");
    const identity = await adminIdentity(ctx, "Editor", areaFor(enquiry));
    if (!emailConfigured()) throw new Error("Email sending isn't set up yet. Use “Reply in your email app” instead.");
    const cleanSubject = cleanText(subject, 160);
    const cleanBody = cleanText(body, 10000);
    if (!cleanSubject || cleanBody.length < 2) throw new Error("Write a subject and a message.");
    const noteId = await ctx.db.insert("enquiryNotes", {
      enquiryId: id,
      kind: "email",
      body: `Sending: ${cleanSubject}\n\n${cleanBody}`,
      author: identity.email,
      createdAt: Date.now(),
    });
    const patch: Partial<Doc<"enquiries">> = { lastActivityAt: Date.now() };
    if (enquiry.kind === "application") {
      if (!enquiry.reviewStage || enquiry.reviewStage === "New") {
        patch.reviewStage = "Reviewing";
        patch.status = "In progress";
      }
    } else if (!enquiry.stage || enquiry.stage === "New") {
      patch.stage = "Contacted";
      patch.status = "In progress";
    }
    await ctx.db.patch(id, patch);
    await ctx.scheduler.runAfter(0, internal.crm.deliverReply, {
      noteId,
      to: enquiry.email,
      // Answers land in the shared team inbox, not one person's mailbox.
      replyTo: await teamInbox(ctx, enquiry.kind),
      subject: cleanSubject,
      body: cleanBody,
    });
    await logActivity(ctx, identity.email, "Replied", enquiry.kind === "application" ? "Application" : "Enquiry", enquiry.name);
  },
});

export const deliverReply = internalAction({
  args: { noteId: v.id("enquiryNotes"), to: v.string(), replyTo: v.string(), subject: v.string(), body: v.string() },
  handler: async (ctx, { noteId, to, replyTo, subject, body }) => {
    const result = await sendEmail({ to: [to], replyTo, subject, html: emailLayout(textToHtml(body)) });
    await ctx.runMutation(internal.crm.markReply, { noteId, subject, body, error: result.sent ? undefined : result.reason });
  },
});

export const markReply = internalMutation({
  args: { noteId: v.id("enquiryNotes"), subject: v.string(), body: v.string(), error: v.optional(v.string()) },
  handler: async (ctx, { noteId, subject, body, error }) => {
    const note = await ctx.db.get(noteId);
    if (!note) return;
    await ctx.db.patch(noteId, { body: `${error ? `Not delivered (${error}): ` : "Sent: "}${subject}\n\n${body}` });
  },
});
