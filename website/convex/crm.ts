import { v } from "convex/values";
import { internalAction, internalMutation, mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { DEFAULT_CONTACT_EMAIL, DEFAULT_PARTNERSHIPS_EMAIL } from "./siteDefaults";
import type { Doc, Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { applicationStage, enquiryStage } from "./schema";
import { adminIdentity, cleanText, EMAIL_PATTERN, logActivity } from "./lib";
import { emailConfigured, emailLayout, escapeHtml, sendEmail, siteUrl, textToHtml } from "./email";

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
    if (patch.reviewStage && enquiry.kind === "application" && emailConfigured()) {
      await ctx.scheduler.runAfter(0, internal.crm.deliverStatusEmail, {
        to: enquiry.email,
        name: enquiry.name,
        opportunityTitle: enquiry.opportunityTitle ?? enquiry.opportunity ?? "the opportunity",
        stage: patch.reviewStage,
      });
    }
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

/** Public status check for an applicant, using the reference shown when they applied. */
export const applicationStatus = query({
  args: { reference: v.string() },
  handler: async (ctx, { reference }) => {
    const clean = reference.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    const suffix = clean.replace(/^TGC/, "");
    if (suffix.length < 4) return null;
    const rows = await ctx.db.query("enquiries").withIndex("by_kind", (q) => q.eq("kind", "application")).order("desc").take(500);
    const match = rows.find((row) => String(row._id).slice(-6).toUpperCase() === suffix.slice(-6));
    if (!match) return null;
    return {
      reference: `TGC-${String(match._id).slice(-6).toUpperCase()}`,
      opportunityTitle: match.opportunityTitle ?? match.opportunity?.replace(/-/g, " ") ?? "the opportunity",
      stage: match.reviewStage ?? "New",
      receivedAt: match.createdAt,
      updatedAt: match.lastActivityAt ?? match.createdAt,
      interviewAt: match.interviewAt ?? null,
    };
  },
});

/* Interview scheduling ---------------------------------------------- */

function interviewWhen(at: number) {
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" }).format(at);
}

export const scheduleInterview = mutation({
  args: { id: v.id("enquiries"), at: v.optional(v.union(v.number(), v.null())), link: v.optional(v.string()), notes: v.optional(v.string()) },
  handler: async (ctx, { id, at, link, notes }) => {
    const enquiry = await ctx.db.get(id);
    if (!enquiry) throw new Error("This application no longer exists.");
    if (enquiry.kind !== "application") throw new Error("Interview scheduling is only for applications.");
    const identity = await adminIdentity(ctx, "Editor", "applications");
    const when = at === undefined ? enquiry.interviewAt : at === null ? undefined : at;
    if (when !== undefined && (!Number.isFinite(when) || when <= Date.now())) throw new Error("Choose an interview date and time in the future.");
    const cleanLink = (link ?? enquiry.interviewLink ?? "").trim().slice(0, 500);
    if (cleanLink && !/^https:\/\//i.test(cleanLink)) throw new Error("The interview link must start with https://.");
    const cleanNotes = (notes ?? enquiry.interviewNotes ?? "").trim().slice(0, 2000) || undefined;
    if (when === undefined) {
      if (enquiry.interviewAt === undefined && !enquiry.interviewLink && !enquiry.interviewNotes) return;
      await ctx.db.patch(id, { interviewAt: undefined, interviewLink: undefined, interviewNotes: undefined });
      await addTimeline(ctx, id, "change", "Interview details cleared", identity.email);
      await logActivity(ctx, identity.email, "Cleared interview", "Application", enquiry.name);
      return;
    }
    const movedToInterview = !["Interview", "Offer made", "Hired", "Not progressing", "Withdrawn"].includes(enquiry.reviewStage ?? "New");
    await ctx.db.patch(id, {
      interviewAt: when,
      interviewLink: cleanLink || undefined,
      interviewNotes: cleanNotes,
      ...(movedToInterview ? { reviewStage: "Interview" as const, status: "In progress" as const } : {}),
    });
    await addTimeline(ctx, id, "change", `Interview set for ${interviewWhen(when)} (Nairobi time)${cleanLink ? " · joining link added" : ""}`, identity.email);
    await logActivity(ctx, identity.email, "Scheduled interview", "Application", enquiry.name);
    if (emailConfigured()) {
      await ctx.scheduler.runAfter(0, internal.crm.deliverInterviewEmail, {
        to: enquiry.email,
        name: enquiry.name,
        opportunityTitle: enquiry.opportunityTitle ?? enquiry.opportunity ?? "the opportunity",
        at: when,
        link: cleanLink || undefined,
        notes: cleanNotes,
      });
    }
  },
});

export const deliverInterviewEmail = internalAction({
  args: { to: v.string(), name: v.string(), opportunityTitle: v.string(), at: v.number(), link: v.optional(v.string()), notes: v.optional(v.string()) },
  handler: async (ctx, { to, name, opportunityTitle, at, link, notes }) => {
    const subject = `Interview invitation: ${opportunityTitle}`;
    const whenText = interviewWhen(at);
    const body = `<h1 style="font-size:22px;margin:0 0 12px">Interview invitation</h1>
<p style="margin:0 0 16px">Hello ${escapeHtml(name)},</p>
<p style="margin:0 0 16px">Thank you for applying for <strong>${escapeHtml(opportunityTitle)}</strong>. We would like to invite you to an interview on <strong>${escapeHtml(whenText)}</strong> (Nairobi time).</p>
${link ? `<p style="margin:0 0 16px"><a href="${escapeHtml(link)}" style="color:#1f3954">Join the interview</a><br /><span style="color:#5b6775;font-size:14px">${escapeHtml(link)}</span></p>` : ""}
${notes ? `<p style="margin:0 0 16px">${escapeHtml(notes).replace(/\n/g, "<br />")}</p>` : ""}
<p style="margin:0 0 16px">If this time does not work for you, reply to this email and we will find another.</p>`;
    const result = await sendEmail({ to: [to], subject, html: emailLayout(body) });
    await ctx.runMutation(internal.emailLog.log, {
      to,
      subject,
      kind: "Interview invitation",
      status: result.sent ? "sent" : "failed",
      error: result.sent ? undefined : result.reason,
    });
  },
});

export const deliverStatusEmail = internalAction({
  args: { to: v.string(), name: v.string(), opportunityTitle: v.string(), stage: applicationStage },
  handler: async (ctx, { to, name, opportunityTitle, stage }) => {
    const site = siteUrl();
    const body = `<h1 style="font-size:22px;margin:0 0 12px">Update on your application</h1>
<p style="margin:0 0 16px">Hello ${escapeHtml(name)},</p>
<p style="margin:0 0 16px">Your application for <strong>${escapeHtml(opportunityTitle)}</strong> is now at the <strong>${escapeHtml(stage)}</strong> stage.</p>
<p style="margin:0 0 16px">We'll be in touch with the next steps. If you have any questions, reply to this email.</p>
${site ? `<p style="margin:0 0 8px"><a href="${site}/work-with-us" style="color:#1f3954">View opportunities</a></p>` : ""}`;
    const subject = `Update on your application: ${stage}`;
    const result = await sendEmail({ to: [to], subject, html: emailLayout(body) });
    await ctx.runMutation(internal.emailLog.log, {
      to,
      subject,
      kind: "Application status",
      status: result.sent ? "sent" : "failed",
      error: result.sent ? undefined : result.reason,
    });
  },
});
