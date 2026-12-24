import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { DEFAULT_FOOTER_COLUMNS } from "./siteDefaults";

export type CmsRole = "Owner" | "Editor" | "Viewer";

export const roleRank: Record<CmsRole, number> = { Viewer: 1, Editor: 2, Owner: 3 };

/**
 * Areas of the CMS a member can be limited to. Collections use their own key
 * (team, events…). Owners always have every area.
 */
export const CMS_AREAS = [
  "pages",
  "design",
  "partners",
  "media",
  "enquiries",
  "applications",
  "registrations",
  "newsletter",
  "forms",
  "redirects",
  "settings",
] as const;

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function adminEmails() {
  return (process.env.CMS_ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function cleanText(value: string | undefined, max = 500) {
  return (value ?? "").trim().slice(0, max);
}

export function safeHref(value: string | undefined) {
  const href = (value ?? "").trim();
  if (!href) return undefined;
  if (href.startsWith("/") && !href.startsWith("//")) return href.slice(0, 500);
  if (/^https:\/\//i.test(href)) return href.slice(0, 500);
  return undefined;
}

export function randomToken() {
  return `${crypto.randomUUID()}${crypto.randomUUID()}`.replace(/-/g, "");
}

export async function requireIdentity(ctx: QueryCtx | MutationCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Sign in to continue.");
  const email = identity.email?.trim().toLowerCase();
  if (!email) {
    throw new Error(
      "Your WorkOS access token has no email claim. Add `email` and `email_verified` to the WorkOS AuthKit JWT template so Convex can authorise this account.",
    );
  }
  const emailVerified = identity.emailVerified as unknown;
  if (emailVerified === false || emailVerified === "false") {
    throw new Error("Verify your email address before managing CMS content.");
  }
  return { email, name: identity.name ?? identity.givenName ?? email };
}

export type AdminIdentity = {
  email: string;
  name: string;
  role: CmsRole;
  isRoot: boolean;
  memberId?: Doc<"cmsMembers">["_id"];
  sections: string[] | null;
};

/**
 * Checks the signed-in account is an active CMS member with at least `minimum`
 * role and, when `area` is given, that the member may work in that area.
 */
export async function adminIdentity(
  ctx: QueryCtx | MutationCtx,
  minimum: CmsRole = "Viewer",
  area?: string,
): Promise<AdminIdentity> {
  const identity = await requireIdentity(ctx);
  const isRoot = adminEmails().includes(identity.email);
  const member = await ctx.db
    .query("cmsMembers")
    .withIndex("by_email", (q) => q.eq("email", identity.email))
    .first();

  if (!isRoot && !member) {
    throw new Error("This account is not authorised to manage CMS content.");
  }
  if (!isRoot && member?.status !== "Active") {
    throw new Error("This CMS account has been disabled.");
  }

  const role: CmsRole = isRoot ? "Owner" : (member?.role ?? "Viewer");
  if (roleRank[role] < roleRank[minimum]) {
    throw new Error(`This action needs ${minimum.toLowerCase()} access.`);
  }
  const sections = role === "Owner" || !member?.sections?.length ? null : member.sections;
  if (area && minimum !== "Viewer" && sections && !sections.includes(area)) {
    throw new Error("Your account can't change this part of the CMS. Ask an Owner for access.");
  }

  return {
    email: identity.email,
    name: identity.name || member?.name || identity.email,
    role,
    isRoot,
    memberId: member?._id,
    sections,
  };
}

export async function logActivity(
  ctx: MutationCtx,
  actor: string,
  action: string,
  entity: string,
  title: string,
  detail?: string,
) {
  await ctx.db.insert("activity", {
    action,
    entity,
    title: title.slice(0, 160),
    actor,
    detail: detail?.slice(0, 240),
    createdAt: Date.now(),
  });
  const recent = await ctx.db.query("activity").withIndex("by_created_at").order("asc").take(301);
  if (recent.length > 300) {
    for (const row of recent.slice(0, recent.length - 300)) await ctx.db.delete(row._id);
  }
}

/** Keeps a copy of a settings object before it changes (12 kept per item). */
export async function saveSettingsRevision(
  ctx: MutationCtx,
  kind: string,
  label: string,
  snapshot: unknown,
  savedBy: string,
  refId?: string,
) {
  await ctx.db.insert("settingsRevisions", { kind, refId, label, snapshot, savedAt: Date.now(), savedBy });
  const history = await ctx.db
    .query("settingsRevisions")
    .withIndex("by_kind", (q) => q.eq("kind", kind).eq("refId", refId))
    .order("desc")
    .take(20);
  for (const old of history.slice(12)) await ctx.db.delete(old._id);
}

export { DEFAULT_FOOTER_COLUMNS };

export const DEFAULT_CMS_SETTINGS = {
  requireApproval: true,
  enquiryRetentionMonths: 24,
  registrationRetentionMonths: 12,
  subscriberRetentionMonths: 12,
  emailLogRetentionMonths: 12,
  cookieConsentRetentionMonths: 12,
  analyticsRetentionMonths: 13,
  goalLabels: [] as { goal: string; label: string }[],
  analyticsEnabled: true,
  cookieNoticeEnabled: false,
  cookieNoticeText:
    "This site counts page visits anonymously, without cookies, to understand which pages are useful. No personal data is collected unless you send us a form.",
  seoDefaultDescription:
    "We create and deliver meaningful gatherings, experiences and convenings that bring people, ideas and opportunities into the same room.",
  seoDefaultImage: undefined as string | undefined,
  organizationLegalName: "The Gathering & Co.",
  footerColumns: DEFAULT_FOOTER_COLUMNS,
};

export type CmsSettingsValue = typeof DEFAULT_CMS_SETTINGS;

export async function getCmsSettings(ctx: QueryCtx | MutationCtx): Promise<CmsSettingsValue> {
  const row = await ctx.db.query("cmsSettings").withIndex("by_key", (q) => q.eq("key", "global")).first();
  if (!row) return DEFAULT_CMS_SETTINGS;
  return {
    requireApproval: row.requireApproval,
    enquiryRetentionMonths: row.enquiryRetentionMonths,
    registrationRetentionMonths: row.registrationRetentionMonths,
    subscriberRetentionMonths: row.subscriberRetentionMonths ?? DEFAULT_CMS_SETTINGS.subscriberRetentionMonths,
    emailLogRetentionMonths: row.emailLogRetentionMonths ?? DEFAULT_CMS_SETTINGS.emailLogRetentionMonths,
    cookieConsentRetentionMonths: row.cookieConsentRetentionMonths ?? DEFAULT_CMS_SETTINGS.cookieConsentRetentionMonths,
    analyticsRetentionMonths: row.analyticsRetentionMonths ?? DEFAULT_CMS_SETTINGS.analyticsRetentionMonths,
    goalLabels: row.goalLabels ?? [],
    analyticsEnabled: row.analyticsEnabled,
    cookieNoticeEnabled: row.cookieNoticeEnabled,
    cookieNoticeText: row.cookieNoticeText,
    seoDefaultDescription: row.seoDefaultDescription,
    seoDefaultImage: row.seoDefaultImage,
    organizationLegalName: row.organizationLegalName,
    footerColumns: row.footerColumns,
  };
}

/**
 * Asks the website to refresh cached pages for these tags. Does nothing unless
 * SITE_URL and REVALIDATE_SECRET are set on the Convex deployment; pages then
 * refresh on their normal cache lifetime instead.
 */
/** Saves that change what the Knowledge Hub copies into its documents (team, services, figures, contacts). */
const ORG_TAGS = /^(site|pages|collection:(team|services|platforms|experiences|\*))$/;

export async function scheduleRevalidate(ctx: MutationCtx, tags: string[]) {
  // Tell the Knowledge Hub, so its documents update about a minute after the save.
  if (tags.some((t) => ORG_TAGS.test(t))) await ctx.scheduler.runAfter(0, internal.tgc.organisationChanged, {});
  if (!process.env.SITE_URL || !process.env.REVALIDATE_SECRET) return;
  await ctx.scheduler.runAfter(0, internal.site.revalidate, { tags: [...new Set(tags)] });
}

export const LOCK_TTL_MS = 60_000;
