import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import schema from "../../convex/schema";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";

const modules = import.meta.glob("../../convex/**/*.ts");

const OWNER = { email: "owner@example.com", name: "Owner Person", emailVerified: true, subject: "owner", issuer: "https://api.workos.com/" };
const EDITOR = { email: "editor@example.com", name: "Editor Person", emailVerified: true, subject: "editor", issuer: "https://api.workos.com/" };

function setup() {
  const t = convexTest(schema, modules);
  return { t, owner: t.withIdentity(OWNER), editor: t.withIdentity(EDITOR) };
}

async function addEditor(owner: ReturnType<typeof setup>["owner"], sections?: string[]) {
  await owner.mutation(api.cms.saveMember, { email: EDITOR.email, name: EDITOR.name, role: "Editor", status: "Active", sections });
}

beforeEach(() => {
  vi.stubEnv("CMS_ADMIN_EMAILS", OWNER.email);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("content collections", () => {
  test("seeding copies the current site content once", async () => {
    const { t, owner } = setup();
    expect((await t.query(api.content.publicList, { collection: "experiences" })).seeded).toBe(false);
    const first = await owner.mutation(api.content.seedCollection, { collection: "experiences" });
    expect(first.seeded).toBe(4);
    const second = await owner.mutation(api.content.seedCollection, { collection: "experiences" });
    expect(second.seeded).toBe(0);
    const list = await t.query(api.content.publicList, { collection: "experiences" });
    expect(list.seeded).toBe(true);
    expect(list.items.map((item) => item.slug)).toEqual([
      "generation-mental-health-conference",
      "africa-childcare-forum-2026",
      "tedx-riara-university",
      "gor-mahia-book-launch",
    ]);
  });

  test("drafts can be incomplete, publishing needs required fields", async () => {
    const { t, owner } = setup();
    const draft = await owner.mutation(api.content.saveEntry, { collection: "insights", title: "Why we gather", slug: "", status: "Draft", data: {} });
    expect(draft.slug).toBe("why-we-gather");
    await expect(
      owner.mutation(api.content.saveEntry, { id: draft.id, collection: "insights", title: "Why we gather", slug: "why-we-gather", status: "Published", data: {} }),
    ).rejects.toThrow(/required before publishing/);
    await owner.mutation(api.content.saveEntry, {
      id: draft.id,
      collection: "insights",
      title: "Why we gather",
      slug: "why-we-gather",
      status: "Published",
      data: { category: "The Art of Gathering", publishedOn: "2026-11-01", excerpt: "A short note.", body: "First paragraph.\n\nSecond.", unknownField: "dropped" },
    });
    const page = await t.query(api.content.publicGet, { collection: "insights", slug: "why-we-gather" });
    expect(page.item?.title).toBe("Why we gather");
    expect(page.item?.data).not.toHaveProperty("unknownField");
  });

  test("web addresses must be unique within a collection", async () => {
    const { owner } = setup();
    await owner.mutation(api.content.saveEntry, { collection: "faqs", title: "Do you travel?", slug: "travel", status: "Draft", data: {} });
    await expect(owner.mutation(api.content.saveEntry, { collection: "faqs", title: "Other", slug: "travel", status: "Draft", data: {} })).rejects.toThrow(/already uses/);
    await expect(owner.mutation(api.content.saveEntry, { collection: "faqs", title: "Bad", slug: "Bad Slug!", status: "Draft", data: {} })).rejects.toThrow(/lowercase/);
  });

  test("editors submit changes to live items for an owner to approve", async () => {
    const { t, owner, editor } = setup();
    await addEditor(owner);
    await owner.mutation(api.content.seedCollection, { collection: "services" });
    const [service] = (await t.query(api.content.publicList, { collection: "services" })).items;

    await expect(
      editor.mutation(api.content.saveEntry, { collection: "faqs", title: "New question", slug: "", status: "Published", data: { topic: "General", answer: "Yes." } }),
    ).rejects.toThrow(/Owner/);

    const result = await editor.mutation(api.content.saveEntry, {
      id: service.id,
      collection: "services",
      title: "Strategy, renamed",
      slug: service.slug,
      status: "Published",
      data: { ...service.data, promise: "A new promise." },
    });
    expect(result.pending).toBe(true);
    expect((await t.query(api.content.publicGet, { collection: "services", slug: service.slug })).item?.title).toBe(service.title);

    const overview = await owner.query(api.content.overview, {});
    expect(overview.review.some((item) => item.kind === "Changes")).toBe(true);

    await expect(editor.mutation(api.content.resolvePending, { id: service.id as Id<"entries">, approve: true })).rejects.toThrow(/owner/i);
    await owner.mutation(api.content.resolvePending, { id: service.id as Id<"entries">, approve: true });
    const live = await t.query(api.content.publicGet, { collection: "services", slug: service.slug });
    expect(live.item?.title).toBe("Strategy, renamed");
    expect(live.item?.data.promise).toBe("A new promise.");
  });

  test("approval can be switched off by an owner", async () => {
    const { owner, editor } = setup();
    await addEditor(owner);
    const settings = await owner.query(api.site.getAdminCmsSettings, {});
    const { seoDefaultImageUrl, ...rest } = settings;
    void seoDefaultImageUrl;
    await expect(editor.mutation(api.site.saveCmsSettings, { settings: { ...rest, requireApproval: false } })).rejects.toThrow(/Owner/);
    await owner.mutation(api.site.saveCmsSettings, { settings: { ...rest, requireApproval: false } });
    const saved = await editor.mutation(api.content.saveEntry, { collection: "faqs", title: "Do you travel?", slug: "", status: "Published", data: { topic: "General", answer: "Yes." } });
    expect(saved.pending).toBe(false);
  });

  test("members limited to certain areas can't change others", async () => {
    const { owner, editor } = setup();
    await addEditor(owner, ["events"]);
    await editor.mutation(api.content.saveEntry, { collection: "events", title: "Summit", slug: "", status: "Draft", data: {} });
    await expect(editor.mutation(api.content.saveEntry, { collection: "team", title: "Someone", slug: "", status: "Draft", data: {} })).rejects.toThrow(/can't change this part/);
  });

  test("scheduled items publish themselves at the chosen time", async () => {
    vi.useFakeTimers();
    const { t, owner } = setup();
    const publishAt = Date.now() + 60 * 60 * 1000;
    await owner.mutation(api.content.saveEntry, {
      collection: "faqs",
      title: "When do registrations open?",
      slug: "",
      status: "Scheduled",
      publishAt,
      data: { topic: "Registrations", answer: "Soon." },
    });
    const saved = async () => (await t.query(api.content.publicList, { collection: "faqs" })).items.filter((item) => !item.id.startsWith("seed:"));
    expect(await saved()).toHaveLength(0);
    vi.advanceTimersByTime(60 * 60 * 1000 + 1000);
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(await saved()).toHaveLength(1);
  });

  test("speaking appearances link to a team member and show on the site", async () => {
    const { t, owner } = setup();
    await owner.mutation(api.content.seedCollection, { collection: "team" });
    const jack = (await t.query(api.content.publicList, { collection: "team" })).items.find((item) => item.slug === "jack-sedah-jr")!;
    await owner.mutation(api.content.saveEntry, {
      collection: "appearances",
      title: "Nairobi Youth Leadership Summit",
      slug: "",
      status: "Published",
      data: { person: jack.id, role: "Moderator", date: "2026-09-20", topic: "Youth and the future of work" },
    });
    const list = await t.query(api.content.publicList, { collection: "appearances" });
    expect(list.items).toHaveLength(1);
    expect(list.items[0].title).toBe("Nairobi Youth Leadership Summit");
    expect(list.refs[jack.id]?.title).toBe("Jack Sedah Jr.");
  });

  test("built-in items added later reach an already imported collection once", async () => {
    const { t, owner } = setup();
    await owner.mutation(api.content.saveEntry, { collection: "faqs", title: "Our own question?", slug: "", status: "Published", data: { topic: "General", answer: "Yes." } });
    const late = "book-a-moderator-or-speaker";
    const list = async () => (await t.query(api.content.publicList, { collection: "faqs" })).items;
    // Shown on the site before anyone opens FAQs in the CMS.
    expect((await list()).some((item) => item.slug === late)).toBe(true);
    expect((await owner.mutation(api.content.seedCollection, { collection: "faqs" })).seeded).toBe(1);
    const added = (await list()).find((item) => item.slug === late)!;
    expect(added.id.startsWith("seed:")).toBe(false);
    expect((await owner.mutation(api.content.seedCollection, { collection: "faqs" })).seeded).toBe(0);
    // Once removed by an editor it stays removed.
    await owner.mutation(api.content.deleteEntry, { id: added.id as never });
    expect((await owner.mutation(api.content.seedCollection, { collection: "faqs" })).seeded).toBe(0);
    expect((await list()).some((item) => item.slug === late)).toBe(false);
  });

  test("deleted items go to the bin and come back as drafts", async () => {
    const { t, owner } = setup();
    await owner.mutation(api.content.seedCollection, { collection: "team" });
    const before = (await t.query(api.content.publicList, { collection: "team" })).items;
    const [member] = before;
    await owner.mutation(api.content.deleteEntry, { id: member.id as Id<"entries"> });
    expect((await t.query(api.content.publicList, { collection: "team" })).items).toHaveLength(before.length - 1);
    const bin = await owner.query(api.site.listBin, {});
    expect(bin).toHaveLength(1);
    await owner.mutation(api.site.restoreFromBin, { kind: "entry", id: member.id });
    const restored = await owner.query(api.content.getEntry, { id: member.id });
    expect(restored?.status).toBe("Draft");
    await owner.mutation(api.content.deleteEntry, { id: member.id as Id<"entries"> });
    await owner.mutation(api.site.purgeFromBin, { kind: "entry", id: member.id });
    expect(await owner.query(api.site.listBin, {})).toHaveLength(0);
  });

  test("history keeps previous versions that can be restored", async () => {
    const { owner } = setup();
    const saved = await owner.mutation(api.content.saveEntry, { collection: "faqs", title: "Version one", slug: "q", status: "Draft", data: { answer: "One" } });
    await owner.mutation(api.content.saveEntry, { id: saved.id, collection: "faqs", title: "Version two", slug: "q", status: "Draft", data: { answer: "Two" } });
    const entry = await owner.query(api.content.getEntry, { id: saved.id });
    expect(entry?.revisions).toHaveLength(1);
    await owner.mutation(api.content.restoreEntryRevision, { revisionId: entry!.revisions[0].id });
    expect((await owner.query(api.content.getEntry, { id: saved.id }))?.title).toBe("Version one");
  });

  test("preview links show drafts without signing in", async () => {
    const { t, owner } = setup();
    const saved = await owner.mutation(api.content.saveEntry, { collection: "insights", title: "Draft article", slug: "", status: "Draft", data: { excerpt: "Hidden" } });
    const token = await owner.mutation(api.content.createPreviewLink, { id: saved.id as Id<"entries"> });
    const preview = await t.query(api.content.previewGet, { token });
    expect(preview?.item.title).toBe("Draft article");
    await owner.mutation(api.content.revokePreviewLink, { id: saved.id as Id<"entries"> });
    expect(await t.query(api.content.previewGet, { token })).toBeNull();
  });
});

describe("events and registrations", () => {
  async function publishEvent(owner: ReturnType<typeof setup>["owner"], extra: Record<string, unknown> = {}) {
    const saved = await owner.mutation(api.content.saveEntry, {
      collection: "events",
      title: "The Gathering Summit",
      slug: "",
      status: "Published",
      data: { startsAt: Date.now() + 7 * 86400000, format: "In person", eventType: "In-house", summary: "A summit.", registration: "On this site", capacity: 1, waitlist: true, ...extra },
    });
    return saved.id;
  }

  test("events record a type and host for public listings", async () => {
    const { t, owner } = setup();
    const eventId = await publishEvent(owner, { eventType: "Partner", host: "Generation Mental Health" });
    const list = await t.query(api.content.publicList, { collection: "events" });
    expect(list.items.find((item) => item.id === eventId)?.data).toMatchObject({ eventType: "Partner", host: "Generation Mental Health" });
    await expect(owner.mutation(api.content.saveEntry, {
      collection: "events", title: "Untyped event", slug: "untyped-event", status: "Published",
      data: { startsAt: Date.now() + 86400000, format: "Online", summary: "A test event.", registration: "None" },
    })).rejects.toThrow(/Event type/);
    await owner.mutation(api.content.seedCollection, { collection: "events" });
    const rows = await owner.query(api.content.listEntries, { collection: "events" });
    expect(rows.find((row) => row.id === eventId)?.category).toBe("Partner");
  });

  test("ticket types are required and paid tickets start unpaid", async () => {
    const { t, owner } = setup();
    const eventId = await publishEvent(owner, { capacity: 10, tickets: [{ title: "Standard", price: "KES 2,500" }, { title: "Student", price: "Free" }] });
    const consent = { consent: true as const, consentText: "I agree." };
    await expect(t.mutation(api.events.register, { eventId, name: "Amina", email: "amina@example.com", ...consent })).rejects.toThrow(/ticket/);
    await t.mutation(api.events.register, { eventId, name: "Amina", email: "amina@example.com", ticket: "Standard", ...consent });
    await t.mutation(api.events.register, { eventId, name: "Brian", email: "brian@example.com", ticket: "Student", ...consent });
    const rows = await owner.query(api.events.listRegistrations, { eventId: eventId as Id<"entries"> });
    const amina = rows.find((row) => row.name === "Amina")!;
    expect(amina.paymentStatus).toBe("Unpaid");
    expect(rows.find((row) => row.name === "Brian")!.paymentStatus).toBe("Free");
    await owner.mutation(api.events.setPaymentStatus, { id: amina._id, paymentStatus: "Paid" });
    const after = await owner.query(api.events.listRegistrations, { eventId: eventId as Id<"entries"> });
    expect(after.find((row) => row.name === "Amina")!.paymentStatus).toBe("Paid");
  });

  test("capacity, waitlist and cancellation promote the next guest", async () => {
    const { t, owner } = setup();
    const eventId = await publishEvent(owner);
    const consent = { consent: true as const, consentText: "I agree." };
    const first = await t.mutation(api.events.register, { eventId, name: "Amina", email: "amina@example.com", ...consent });
    expect(first.status).toBe("Confirmed");
    const second = await t.mutation(api.events.register, { eventId, name: "Brian", email: "brian@example.com", ...consent });
    expect(second.status).toBe("Waitlist");
    const again = await t.mutation(api.events.register, { eventId, name: "Amina", email: "AMINA@example.com", ...consent });
    expect(again.duplicate).toBe(true);
    await t.mutation(api.events.cancelByCode, { code: first.code });
    const rows = await owner.query(api.events.listRegistrations, { eventId: eventId as Id<"entries"> });
    expect(rows.find((row) => row.email === "brian@example.com")?.status).toBe("Confirmed");
    expect(rows.find((row) => row.email === "amina@example.com")?.status).toBe("Cancelled");
  });

  test("registration closes when the event is full without a waitlist", async () => {
    const { t, owner } = setup();
    const eventId = await publishEvent(owner, { waitlist: false });
    await t.mutation(api.events.register, { eventId, name: "Amina", email: "amina@example.com", consent: true, consentText: "I agree." });
    await expect(t.mutation(api.events.register, { eventId, name: "Brian", email: "brian@example.com", consent: true, consentText: "I agree." })).rejects.toThrow(/full/);
    const status = await t.query(api.events.registrationStatus, { eventId });
    expect(status.open).toBe(false);
  });

  test("check-in marks a guest as arrived", async () => {
    const { t, owner } = setup();
    const eventId = await publishEvent(owner, { capacity: 10 });
    await t.mutation(api.events.register, { eventId, name: "Amina", email: "amina@example.com", consent: true, consentText: "I agree." });
    const [row] = await owner.query(api.events.listRegistrations, { eventId: eventId as Id<"entries"> });
    await owner.mutation(api.events.checkIn, { id: row._id });
    const summary = await owner.query(api.events.registrationSummary, {});
    expect(summary[0].checkedIn).toBe(1);
  });
});

describe("enquiries", () => {
  const enquiry = { kind: "project" as const, name: "Wanjiru", email: "wanjiru@example.com", message: "We are planning a summit.", consent: true as const, sourcePath: "/start-a-project", utmSource: "linkedin" };

  test("files sent with a form are checked, attached and listed", async () => {
    const { t, owner } = setup();
    const storageId = await t.run((ctx) => ctx.storage.store(new Blob(["%PDF-1.4 test"], { type: "application/pdf" })));
    await t.mutation(api.cms.registerEnquiryUpload, { storageId });
    await t.mutation(api.cms.createEnquiry, { ...enquiry, attachments: [{ label: "Brief", fileName: "brief.pdf", storageId }] });
    const [saved] = await owner.query(api.cms.listEnquiries, {});
    expect(saved.attachments?.[0]).toMatchObject({ label: "Brief", fileName: "brief.pdf" });
    expect((saved.attachments?.[0] as { url?: string | null } | undefined)?.url).toBeTruthy();
    // The same file can't be attached twice, and other file types are refused.
    await expect(t.mutation(api.cms.createEnquiry, { ...enquiry, email: "other@example.com", attachments: [{ label: "Brief", fileName: "brief.pdf", storageId }] })).rejects.toThrow(/expired/);
    const script = await t.run((ctx) => ctx.storage.store(new Blob(["alert(1)"], { type: "text/javascript" })));
    await expect(t.mutation(api.cms.registerEnquiryUpload, { storageId: script })).rejects.toThrow(/PDF, Word/);
  });

  test("pipeline stages, owners and notes are tracked on a timeline", async () => {
    const { t, owner } = setup();
    const id = (await t.mutation(api.cms.createEnquiry, enquiry))!;
    await owner.mutation(api.crm.updateEnquiry, { id, stage: "Proposal sent", ownerEmail: OWNER.email, estimatedValue: 450000, tags: ["Corporate"] });
    await owner.mutation(api.crm.addNote, { id, body: "Called, sending proposal Friday." });
    const [saved] = await owner.query(api.cms.listEnquiries, {});
    expect(saved.stage).toBe("Proposal sent");
    expect(saved.status).toBe("In progress");
    expect(saved.tags).toEqual(["corporate"]);
    const timeline = await owner.query(api.crm.timeline, { id });
    expect(timeline.map((note) => note.kind).sort()).toEqual(["change", "note"]);
  });

  test("custom form answers and the source page are stored", async () => {
    const { t, owner } = setup();
    await t.mutation(api.cms.createEnquiry, { ...enquiry, answers: [{ label: "Budget range", value: "KES 1–2m" }] });
    const [saved] = await owner.query(api.cms.listEnquiries, {});
    expect(saved.answers).toEqual([{ label: "Budget range", value: "KES 1–2m" }]);
    expect(saved.sourcePath).toBe("/start-a-project");
  });

  test("replies need email sending to be set up", async () => {
    const { t, owner } = setup();
    const id = (await t.mutation(api.cms.createEnquiry, enquiry))!;
    await expect(owner.mutation(api.crm.sendReply, { id, subject: "Hello", body: "Thanks for writing." })).rejects.toThrow(/isn't set up/);
  });
});

describe("applications", () => {
  const application = { kind: "application" as const, name: "Achieng Otieno", email: "achieng@example.com", phone: "+254 700 000 000", location: "Nairobi", message: "I have coordinated three student conferences.", consent: true as const, opportunity: "event-production-coordinator", answers: [{ label: "Have you worked on events before?", value: "Yes, as a volunteer or student" }] };

  test("an application is saved against its opportunity and kept out of Enquiries", async () => {
    const { t, owner } = setup();
    await t.mutation(api.cms.createEnquiry, application);
    const [saved] = await owner.query(api.cms.listApplications, {});
    expect(saved).toMatchObject({ kind: "application", opportunity: "event-production-coordinator", opportunityTitle: "Event Production Coordinator", reviewStage: "New" });
    expect(await owner.query(api.cms.listEnquiries, {})).toHaveLength(0);
    // The same person can't apply twice for the same opportunity.
    await expect(t.mutation(api.cms.createEnquiry, application)).rejects.toThrow(/already applied/);
  });

  test("applications need an open opportunity", async () => {
    const { t, owner } = setup();
    await expect(t.mutation(api.cms.createEnquiry, { ...application, opportunity: "made-up-role" })).rejects.toThrow(/couldn't find/);
    await expect(t.mutation(api.cms.createEnquiry, { ...application, opportunity: undefined })).rejects.toThrow(/Choose an opportunity/);
    await owner.mutation(api.content.seedCollection, { collection: "opportunities" });
    const entry = await t.run((ctx) => ctx.db.query("entries").withIndex("by_collection_slug", (q) => q.eq("collection", "opportunities").eq("slug", "event-production-coordinator")).first());
    await owner.mutation(api.content.saveEntry, { id: entry!._id, collection: "opportunities", title: entry!.title, slug: entry!.slug, status: "Published", data: { ...entry!.data, applicationsClosed: true } });
    await expect(t.mutation(api.cms.createEnquiry, application)).rejects.toThrow(/closed/);
    await owner.mutation(api.content.saveEntry, { id: entry!._id, collection: "opportunities", title: entry!.title, slug: entry!.slug, status: "Published", data: { ...entry!.data, applicationsClosed: false, deadline: "2020-01-31" } });
    await expect(t.mutation(api.cms.createEnquiry, application)).rejects.toThrow(/closed/);
  });

  test("reviewers move applications through the stages and rate them, within their access", async () => {
    const { t, owner, editor } = setup();
    const id = (await t.mutation(api.cms.createEnquiry, application))!;
    const enquiryId = (await t.mutation(api.cms.createEnquiry, { kind: "project", name: "Client", email: "client@example.com", message: "A launch in March.", consent: true }))!;
    await addEditor(owner, ["applications"]);
    await editor.mutation(api.crm.updateEnquiry, { id, reviewStage: "Shortlisted", rating: 4 });
    await editor.mutation(api.crm.addNote, { id, body: "Strong production experience." });
    await expect(editor.mutation(api.crm.updateEnquiry, { id: enquiryId, stage: "Contacted" })).rejects.toThrow(/can't change/);
    const [saved] = await owner.query(api.cms.listApplications, {});
    expect(saved).toMatchObject({ reviewStage: "Shortlisted", rating: 4, status: "In progress" });
    await owner.mutation(api.crm.updateEnquiry, { id, reviewStage: "Hired" });
    expect((await owner.query(api.cms.listApplications, {}))[0].status).toBe("Closed");
    await addEditor(owner, ["enquiries"]);
    await expect(editor.mutation(api.crm.updateEnquiry, { id, rating: 2 })).rejects.toThrow(/can't change/);
  });
});

describe("forms, redirects and data requests", () => {
  test("the name, email and message questions can't be removed", async () => {
    const { t, owner } = setup();
    const [project] = await owner.query(api.forms.adminForms, {});
    const fields = project.form.fields.filter((field) => field.builtin !== "message");
    await expect(owner.mutation(api.forms.saveForm, { ...project.form, fields })).rejects.toThrow(/message/);
    await owner.mutation(api.forms.saveForm, {
      ...project.form,
      fields: [...project.form.fields, { id: "dietary", label: "Catering needs", type: "select", required: false, options: ["None", "Vegetarian options"] }],
    });
    const form = await t.query(api.forms.publicForm, { key: "project" });
    expect(form?.fields.some((field) => field.id === "dietary")).toBe(true);
    expect(form?.fields.some((field) => field.id === "budget")).toBe(true);
  });

  test("redirects refuse loops and reserved paths", async () => {
    const { t, owner } = setup();
    await owner.mutation(api.site.saveRedirect, { from: "/old-team", to: "/our-team", permanent: true });
    await expect(owner.mutation(api.site.saveRedirect, { from: "/our-team", to: "/old-team", permanent: true })).rejects.toThrow(/loop/);
    await expect(owner.mutation(api.site.saveRedirect, { from: "/admin", to: "/", permanent: true })).rejects.toThrow(/reserved/);
    expect(await t.query(api.site.publicRedirects, {})).toEqual([{ from: "/old-team", to: "/our-team", permanent: true }]);
  });

  test("an owner can find and erase someone's personal data", async () => {
    const { t, owner } = setup();
    await t.mutation(api.cms.createSubscriber, { email: "guest@example.com", source: "Footer" });
    await t.mutation(api.cms.createEnquiry, { kind: "project", name: "Guest", email: "guest@example.com", message: "Hello there.", consent: true });
    const found = await owner.query(api.site.findPersonalData, { email: "Guest@Example.com" });
    expect(found.counts).toMatchObject({ subscribers: 1, enquiries: 1 });
    await expect(owner.mutation(api.site.erasePersonalData, { email: "guest@example.com", confirm: "nope" })).rejects.toThrow(/confirm/);
    await owner.mutation(api.site.erasePersonalData, { email: "guest@example.com", confirm: "guest@example.com" });
    expect((await owner.query(api.site.findPersonalData, { email: "guest@example.com" })).counts).toMatchObject({ subscribers: 0, enquiries: 0 });
  });

  test("page views are counted per day without personal data", async () => {
    const { t, owner } = setup();
    await t.mutation(api.site.trackView, { path: "/events?x=1", referrer: "https://www.linkedin.com/feed", host: "gathering.co" });
    await t.mutation(api.site.trackView, { path: "/events", referrer: "https://gathering.co/", host: "gathering.co" });
    await t.mutation(api.site.trackView, { path: "/admin" });
    await t.mutation(api.site.trackView, { path: "/events", agent: "Googlebot/2.1" });
    const summary = await owner.query(api.site.analyticsSummary, { days: 7 });
    expect(summary.totalViews).toBe(2);
    expect(summary.topPages).toEqual([{ label: "/events", count: 2 }]);
    expect(summary.topSources).toEqual([{ label: "linkedin.com", count: 1 }]);
  });
});

describe("site search", () => {
  test("finds built-in content before a collection is imported", async () => {
    const { t } = setup();
    const result = await t.query(api.content.search, { query: "summit" });
    expect(result.results.some((item) => item.href === "/platforms/the-gathering-summit")).toBe(true);
    expect((await t.query(api.content.search, { query: "s" })).results).toEqual([]);
  });

  test("searches published items and pages, and leaves drafts and hidden pages out", async () => {
    const { t, owner } = setup();
    await owner.mutation(api.content.saveEntry, {
      collection: "faqs",
      title: "Do you travel outside Nairobi?",
      slug: "travel",
      status: "Published",
      data: { topic: "General", answer: "Yes, across Kenya and beyond." },
    });
    await owner.mutation(api.content.saveEntry, {
      collection: "faqs",
      title: "Secret draft question",
      slug: "secret-draft",
      status: "Draft",
      data: { topic: "General", answer: "Not published yet." },
    });
    await owner.mutation(api.cms.saveRecord, {
      record: { recordId: "venue-page", slug: "pages/venue-guide", title: "Venue guide", type: "Page", status: "Published", updated: "now", content: { title: "Venue guide", lead: "How to find the venue in Nairobi." } },
    });
    await owner.mutation(api.cms.saveRecord, {
      record: { recordId: "private-page", slug: "pages/private-note", title: "Private note", type: "Page", status: "Published", updated: "now", content: { title: "Private note", lead: "Hidden planning notes.", hideFromSearch: true } },
    });

    const travel = await t.query(api.content.search, { query: "travel" });
    expect(travel.results[0]).toEqual(
      expect.objectContaining({ title: "Do you travel outside Nairobi?", href: "/faqs#general", type: "Question" }),
    );

    expect((await t.query(api.content.search, { query: "secret" })).results).toEqual([]);
    const venue = await t.query(api.content.search, { query: "venue" });
    expect(venue.results.some((item) => item.href === "/pages/venue-guide")).toBe(true);
    expect((await t.query(api.content.search, { query: "hidden planning" })).results).toEqual([]);
  });
});

describe("pages", () => {
  test("editors can't publish pages when approval is on, and deletes go to the bin", async () => {
    const { owner, editor } = setup();
    await addEditor(owner);
    const record = { recordId: "page-1", slug: "pages/about", title: "About", type: "Page", status: "Published" as const, updated: "now", content: { title: "About" } };
    await expect(editor.mutation(api.cms.saveRecord, { record })).rejects.toThrow(/approval/);
    await editor.mutation(api.cms.saveRecord, { record: { ...record, status: "Review" } });
    await owner.mutation(api.cms.saveRecord, { record });
    await owner.mutation(api.cms.deleteRecord, { recordId: "page-1" });
    expect((await owner.query(api.cms.listRecords, {})).some((item) => item.id === "page-1")).toBe(false);
    expect((await owner.query(api.site.listBin, {}))[0].kind).toBe("page");
  });
});
