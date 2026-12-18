import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import schema from "../../convex/schema";
import { api, internal } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { normalisePhone } from "../../convex/messages";
import { priceInSubunits } from "../../convex/payments";

const modules = import.meta.glob("../../convex/**/*.ts");

const OWNER = { email: "owner@example.com", name: "Owner Person", emailVerified: true, subject: "owner", issuer: "https://api.workos.com/" };
const EDITOR = { email: "editor@example.com", name: "Editor Person", emailVerified: true, subject: "editor", issuer: "https://api.workos.com/" };

function setup() {
  const t = convexTest(schema, modules);
  return { t, owner: t.withIdentity(OWNER), editor: t.withIdentity(EDITOR) };
}

async function addEditor(owner: ReturnType<typeof setup>["owner"]) {
  await owner.mutation(api.cms.saveMember, { email: EDITOR.email, name: EDITOR.name, role: "Editor", status: "Active" });
}

beforeEach(() => {
  vi.stubEnv("CMS_ADMIN_EMAILS", OWNER.email);
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("broken links and redirect suggestions", () => {
  test("missing addresses are counted and get a near-match suggestion", async () => {
    const { t, owner } = setup();
    await t.mutation(api.site.recordNotFound, { path: "/evenets" });
    await t.mutation(api.site.recordNotFound, { path: "/evenets" });
    const list = await owner.query(api.site.listNotFound, {});
    expect(list.rows).toHaveLength(1);
    expect(list.rows[0].hits).toBe(2);
    expect(list.rows[0].suggestions[0]?.path).toBe("/events");
    expect(list.rows[0].suggestions[0]?.reason).toBe("Close spelling");
  });

  test("bots, missing files and admin addresses are not recorded", async () => {
    const { t, owner } = setup();
    await t.mutation(api.site.recordNotFound, { path: "/old-page", agent: "Googlebot/2.1" });
    await t.mutation(api.site.recordNotFound, { path: "/images/missing.png" });
    await t.mutation(api.site.recordNotFound, { path: "/admin/secret" });
    expect((await owner.query(api.site.listNotFound, {})).rows).toHaveLength(0);
  });

  test("saving a redirect clears the matching broken address", async () => {
    const { t, owner } = setup();
    await t.mutation(api.site.recordNotFound, { path: "/evenets" });
    await owner.mutation(api.site.saveRedirect, { from: "/evenets", to: "/events", permanent: true });
    expect((await owner.query(api.site.listNotFound, {})).rows).toHaveLength(0);
  });
});

describe("goal names and analytics", () => {
  test("goal names can be renamed and others keep their built-in name", async () => {
    const { t, owner } = setup();
    await owner.mutation(api.site.saveGoalLabels, { labels: [{ goal: "whatsapp", label: "Chats on WhatsApp" }] });
    const summary = await owner.query(api.site.analyticsSummary, { days: 30 });
    expect(summary.goals.find((goal) => goal.goal === "whatsapp")?.label).toBe("Chats on WhatsApp");
    expect(summary.goals.find((goal) => goal.goal === "call")?.label).toBe("Phone calls started");
    const settings = await owner.query(api.site.getAdminCmsSettings, {});
    expect(settings.goalLabels.find((row) => row.goal === "whatsapp")?.label).toBe("Chats on WhatsApp");
  });
});

describe("retention rules", () => {
  test("new retention settings are owner-only and old subscribers are removed", async () => {
    const { t, owner, editor } = setup();
    await addEditor(owner);
    const current = await owner.query(api.site.getAdminCmsSettings, {});
    const settings = {
      requireApproval: current.requireApproval,
      enquiryRetentionMonths: current.enquiryRetentionMonths,
      registrationRetentionMonths: current.registrationRetentionMonths,
      subscriberRetentionMonths: 6,
      emailLogRetentionMonths: 12,
      cookieConsentRetentionMonths: 12,
      analyticsRetentionMonths: 13,
      analyticsEnabled: current.analyticsEnabled,
      cookieNoticeEnabled: current.cookieNoticeEnabled,
      cookieNoticeText: current.cookieNoticeText,
      seoDefaultDescription: current.seoDefaultDescription,
      organizationLegalName: current.organizationLegalName,
      footerColumns: current.footerColumns,
    };
    await expect(editor.mutation(api.site.saveCmsSettings, { settings })).rejects.toThrow(/Only an Owner/);
    await owner.mutation(api.site.saveCmsSettings, { settings });
    expect((await owner.query(api.site.getAdminCmsSettings, {})).subscriberRetentionMonths).toBe(6);

    const old = Date.now() - 400 * 86_400_000;
    await t.run(async (ctx) => {
      await ctx.db.insert("subscribers", { email: "old@example.com", source: "website", status: "Unsubscribed", createdAt: old, updatedAt: old });
      await ctx.db.insert("subscribers", { email: "new@example.com", source: "website", status: "Unsubscribed", createdAt: Date.now(), updatedAt: Date.now() });
    });
    const summary = await owner.query(api.site.retentionSummary, {});
    expect(summary.rules.find((rule) => rule.key === "subscribers")?.candidates).toBe("1");
    await t.mutation(internal.site.applyRetention, {});
    const left = await t.run((ctx) => ctx.db.query("subscribers").collect());
    expect(left.map((row) => row.email)).toEqual(["new@example.com"]);
  });
});

describe("newsletter results", () => {
  test("opens, clicks and bounces are counted once and shown in stats", async () => {
    const { t, owner } = setup();
    const id = await owner.mutation(api.newsletter.saveCampaign, { subject: "Hello", body: "A short newsletter body to send to readers." });
    const token = "t".repeat(40);
    await t.run(async (ctx) => {
      await ctx.db.patch(id as Id<"campaigns">, { status: "Sent", recipients: 2, sentCount: 2, sentAt: Date.now() });
      await ctx.db.insert("subscribers", { email: "reader@example.com", source: "website", status: "Subscribed", createdAt: Date.now(), updatedAt: Date.now(), unsubscribeToken: token });
    });
    await t.mutation(internal.newsletter.recordOpen, { campaignId: id, token });
    await t.mutation(internal.newsletter.recordOpen, { campaignId: id, token });
    await t.mutation(internal.newsletter.recordClick, { campaignId: id, token, url: "https://example.com/article" });
    await t.mutation(internal.newsletter.recordProviderEvent, { type: "bounced", emails: ["bad@example.com"], campaignId: id, detail: "Mailbox not found" });
    await t.mutation(internal.newsletter.recordProviderEvent, { type: "delivered", emails: ["reader@example.com"], campaignId: id });
    const stats = await owner.query(api.newsletter.campaignStats, {});
    expect(stats.stats[id].opened).toBe(1);
    expect(stats.stats[id].clicked).toBe(1);
    expect(stats.stats[id].delivered).toBe(1);
    expect(stats.stats[id].bounced).toBe(1);
    expect(stats.problems[0]?.email).toBe("bad@example.com");
    expect(stats.problems[0]?.detail).toBe("Mailbox not found");
  });

  test("unknown tokens are ignored", async () => {
    const { t, owner } = setup();
    const id = await owner.mutation(api.newsletter.saveCampaign, { subject: "Hello", body: "A short newsletter body to send to readers." });
    await t.run(async (ctx) => {
      await ctx.db.patch(id as Id<"campaigns">, { status: "Sent", recipients: 1, sentCount: 1, sentAt: Date.now() });
    });
    await t.mutation(internal.newsletter.recordOpen, { campaignId: id, token: "x".repeat(40) });
    expect((await owner.query(api.newsletter.campaignStats, {})).stats[id].opened).toBe(0);
  });
});

describe("site health", () => {
  test("errors with the same page and message are grouped, then solved", async () => {
    const { t, owner } = setup();
    await t.mutation(internal.system.recordError, { path: "/events", message: "Boom", source: "page" });
    await t.mutation(internal.system.recordError, { path: "/events", message: "Boom", source: "page" });
    const errors = await owner.query(api.system.listErrors, {});
    expect(errors.rows).toHaveLength(1);
    expect(errors.rows[0].count).toBe(2);
    expect(errors.open).toBe(1);
    await owner.mutation(api.system.solveError, { id: errors.rows[0]._id, solved: true });
    expect((await owner.query(api.system.listErrors, {})).open).toBe(0);
  });

  test("uptime checks keep the current state and availability", async () => {
    const { t, owner } = setup();
    await t.mutation(internal.system.recordUptime, { ok: true, status: 200, ms: 120 });
    expect((await owner.query(api.system.uptimeSummary, {})).state?.up).toBe(true);
    await t.mutation(internal.system.recordUptime, { ok: false, ms: 300, error: "No answer from the host." });
    const summary = await owner.query(api.system.uptimeSummary, {});
    expect(summary.state?.up).toBe(false);
    expect(summary.checks).toHaveLength(2);
    expect(summary.availability).toBe(0.5);
    expect(summary.checks[0]?.error).toBe("No answer from the host.");
  });
});

describe("payments and messages helpers", () => {
  test("ticket prices and phone numbers are read in the right form", () => {
    expect(priceInSubunits("KES 2,500", "USD")).toMatchObject({ amount: 250000, currency: "KES" });
    expect(priceInSubunits("2500", "kes")).toMatchObject({ amount: 250000, currency: "KES" });
    expect(priceInSubunits("Free", "KES").amount).toBe(0);
    expect(normalisePhone("0712 345678")).toBe("+254712345678");
    expect(normalisePhone("254712345678")).toBe("+254712345678");
    expect(normalisePhone("+254712345678")).toBe("+254712345678");
    expect(normalisePhone("abc")).toBe("");
  });

  test("a paid ticket can be paid online when Paystack is set up and the event allows it", async () => {
    const { t } = setup();
    vi.stubEnv("PAYSTACK_SECRET_KEY", "sk_test_example");
    const eventId = await t.run((ctx) => ctx.db.insert("entries", {
      collection: "events",
      slug: "paid-summit",
      title: "Paid Summit",
      status: "Published",
      order: 1,
      data: { registration: "On this site", tickets: [{ title: "Standard", price: "KES 2,500", details: "" }], onlinePayments: true, ticketCurrency: "KES" },
      createdAt: Date.now(),
      createdBy: "test",
      updatedAt: Date.now(),
      updatedBy: "test",
    }));
    const result = await t.mutation(api.events.register, { eventId, name: "Guest Person", email: "guest@example.com", consent: true, consentText: "ok", ticket: "Standard" });
    expect(result.status).toBe("Confirmed");
    const info = await t.query(api.payments.paymentInfo, { code: result.code });
    expect(info?.paymentStatus).toBe("Unpaid");
    expect(info?.onlineEnabled).toBe(true);
    expect(info?.amountSubunits).toBe(250000);
  });
});
