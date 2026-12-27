import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const cmsStatus = v.union(
  v.literal("Published"),
  v.literal("Draft"),
  v.literal("Review"),
  v.literal("In development"),
);

export const cmsRole = v.union(
  v.literal("Owner"),
  v.literal("Editor"),
  v.literal("Viewer"),
);

export const partnerTier = v.union(
  v.literal("Principal partner"),
  v.literal("Event partner"),
  v.literal("Programme partner"),
  v.literal("Community partner"),
  v.literal("Media partner"),
  v.literal("Sponsor"),
  v.literal("Client"),
  v.literal("Collaborator"),
);

const pageBlockItem = v.object({
  question: v.optional(v.string()),
  answer: v.optional(v.string()),
  title: v.optional(v.string()),
  body: v.optional(v.string()),
  image: v.optional(v.string()),
  imageAlt: v.optional(v.string()),
  label: v.optional(v.string()),
  value: v.optional(v.string()),
  href: v.optional(v.string()),
  linkLabel: v.optional(v.string()),
  features: v.optional(v.array(v.string())),
});

export const pageBlock = v.object({
  id: v.string(),
  type: v.union(
    v.literal("rich-text"),
    v.literal("image"),
    v.literal("quote"),
    v.literal("callout"),
    v.literal("faq"),
    v.literal("divider"),
    v.literal("card-grid"),
    v.literal("two-column"),
    v.literal("stats"),
    v.literal("video"),
    v.literal("tabs"),
    v.literal("gallery"),
    v.literal("logos"),
    v.literal("steps"),
    v.literal("embed"),
    v.literal("contact"),
    v.literal("countdown"),
    v.literal("timeline"),
    v.literal("pricing"),
    v.literal("testimonials"),
    v.literal("events-list"),
    v.literal("team-grid"),
    v.literal("map"),
    v.literal("split"),
    v.literal("buttons"),
    v.literal("ticker"),
  ),
  eyebrow: v.optional(v.string()),
  title: v.optional(v.string()),
  body: v.optional(v.string()),
  image: v.optional(v.string()),
  videoUrl: v.optional(v.string()),
  linkLabel: v.optional(v.string()),
  linkUrl: v.optional(v.string()),
  background: v.optional(v.string()),
  textColor: v.optional(v.string()),
  textAlign: v.optional(v.union(v.literal("left"), v.literal("center"), v.literal("right"))),
  spacing: v.optional(v.union(v.literal("compact"), v.literal("standard"), v.literal("generous"))),
  /** Countdown: the date and time it counts to (YYYY-MM-DDTHH:MM, Nairobi time). */
  targetDate: v.optional(v.string()),
  /** Collection sections: how many to show. */
  limit: v.optional(v.number()),
  /** Collection sections: a filter (team group, event type). Split: "left" or "right" image. */
  filter: v.optional(v.string()),
  items: v.optional(v.array(pageBlockItem)),
});

export const cmsPageContent = v.object({
  title: v.optional(v.string()),
  lead: v.optional(v.string()),
  body: v.optional(v.string()),
  image: v.optional(v.string()),
  heroEyebrow: v.optional(v.string()),
  primaryActionLabel: v.optional(v.string()),
  primaryActionUrl: v.optional(v.string()),
  secondaryActionLabel: v.optional(v.string()),
  secondaryActionUrl: v.optional(v.string()),
  heroProofPoints: v.optional(v.array(v.string())),
  heroCaptionOne: v.optional(v.string()),
  heroCaptionTwo: v.optional(v.string()),
  heroBottomLeft: v.optional(v.string()),
  heroBottomRight: v.optional(v.string()),
  status: v.optional(v.union(v.literal("Published"), v.literal("Draft"), v.literal("Review"))),
  seoTitle: v.optional(v.string()),
  seoDescription: v.optional(v.string()),
  socialImage: v.optional(v.string()),
  /** Keeps this page out of search engines and the sitemap. */
  hideFromSearch: v.optional(v.boolean()),
  sections: v.optional(v.array(pageBlock)),
  replaceDefaultSections: v.optional(v.boolean()),
});

export const cmsDesign = v.object({
  paper: v.string(),
  paperDeep: v.string(),
  ink: v.string(),
  muted: v.string(),
  accent: v.string(),
  accentSoft: v.string(),
  dark: v.string(),
  darkAlt: v.string(),
  font: v.string(),
  displayFont: v.string(),
  logoMark: v.string(),
  logoText: v.optional(v.string()),
  logoImageUrl: v.string(),
  faviconUrl: v.string(),
  navigation: v.array(v.object({
    label: v.string(),
    href: v.string(),
    /** Opens in a new browser tab. */
    newTab: v.optional(v.boolean()),
    /** Shown as an outlined button in the menu. */
    highlight: v.optional(v.boolean()),
    /** Links shown in a dropdown under this item. */
    children: v.optional(v.array(v.object({ label: v.string(), href: v.string(), newTab: v.optional(v.boolean()) }))),
  })),
  headerActionLabel: v.string(),
  headerActionUrl: v.string(),
  footerTagline: v.string(),
  footerCopyright: v.string(),
  footerPrivacyUrl: v.string(),
  footerTermsUrl: v.string(),
  showAdminFooterLink: v.boolean(),
  contentWidth: v.number(),
  cornerRadius: v.number(),
  /** Text size across the website, as a percentage (100 is the normal size). */
  headingSize: v.optional(v.number()),
  subheadingSize: v.optional(v.number()),
  bodySize: v.optional(v.number()),
});

export const entryStatus = v.union(
  v.literal("Draft"),
  v.literal("Review"),
  v.literal("Scheduled"),
  v.literal("Published"),
  v.literal("Archived"),
);

export const enquiryStage = v.union(
  v.literal("New"),
  v.literal("Contacted"),
  v.literal("Meeting booked"),
  v.literal("Proposal sent"),
  v.literal("Won"),
  v.literal("Lost"),
  v.literal("Not a fit"),
);

/** Where an application to an opportunity is in the review. */
export const applicationStage = v.union(
  v.literal("New"),
  v.literal("Reviewing"),
  v.literal("Shortlisted"),
  v.literal("Interview"),
  v.literal("Offer made"),
  v.literal("Hired"),
  v.literal("Not progressing"),
  v.literal("Withdrawn"),
);

export const formFieldType = v.union(
  v.literal("text"),
  v.literal("email"),
  v.literal("tel"),
  v.literal("url"),
  v.literal("textarea"),
  v.literal("select"),
  v.literal("date"),
  v.literal("number"),
  v.literal("file"),
);

export const formField = v.object({
  id: v.string(),
  /** Built-in fields map to enquiry columns; custom fields are stored as answers. */
  builtin: v.optional(v.string()),
  label: v.string(),
  type: formFieldType,
  required: v.boolean(),
  hidden: v.optional(v.boolean()),
  help: v.optional(v.string()),
  placeholder: v.optional(v.string()),
  options: v.optional(v.array(v.string())),
  width: v.optional(v.union(v.literal("full"), v.literal("half"))),
});

/** A holiday or occasion: homepage hero, decoration and logo accent, on between its dates. */
export const season = v.object({
  id: v.string(),
  name: v.string(),
  enabled: v.boolean(),
  start: v.optional(v.string()),
  end: v.optional(v.string()),
  theme: v.union(v.literal("festive"), v.literal("new-year"), v.literal("eid"), v.literal("diwali"), v.literal("easter"), v.literal("kenya"), v.literal("valentines"), v.literal("brand")),
  logoAccent: v.union(v.literal("none"), v.literal("santa-hat")),
  heroEnabled: v.boolean(),
  kicker: v.string(),
  headline: v.string(),
  highlight: v.string(),
  body: v.string(),
  primaryLabel: v.string(),
  primaryHref: v.string(),
  secondaryLabel: v.string(),
  secondaryHref: v.string(),
  noticeTitle: v.string(),
  noticeBody: v.string(),
  badgeTop: v.string(),
  badgeTitle: v.string(),
  badgeNote: v.string(),
});

/** A call to action shown just above the footer, on the pages it lists. */
export const closingCta = v.object({
  id: v.string(),
  name: v.string(),
  enabled: v.boolean(),
  pages: v.string(),
  kicker: v.string(),
  headline: v.string(),
  highlight: v.string(),
  body: v.string(),
  primaryLabel: v.string(),
  primaryHref: v.string(),
  secondaryLabel: v.string(),
  secondaryHref: v.string(),
  image: v.optional(v.string()),
  imageAlt: v.string(),
  cards: v.array(v.object({ icon: v.string(), label: v.string(), href: v.optional(v.string()) })),
});

/** Pop-up, announcement schedule and floating contact button. All optional. */
export const siteExtras = v.object({
  /** Holidays and occasions (Settings › Seasons). Missing means the built-in festive season. */
  seasons: v.optional(v.array(season)),
  /** Calls to action above the footer (Settings › Closing calls to action). Missing means the built-in one. */
  ctas: v.optional(v.array(closingCta)),
  announcementStart: v.optional(v.string()),
  announcementEnd: v.optional(v.string()),
  popupEnabled: v.optional(v.boolean()),
  popupTitle: v.optional(v.string()),
  popupBody: v.optional(v.string()),
  popupImage: v.optional(v.string()),
  popupButtonLabel: v.optional(v.string()),
  popupButtonHref: v.optional(v.string()),
  popupDelaySeconds: v.optional(v.number()),
  popupPages: v.optional(v.string()),
  popupFrequencyDays: v.optional(v.number()),
  popupStart: v.optional(v.string()),
  popupEnd: v.optional(v.string()),
  floatingContact: v.optional(v.union(v.literal("off"), v.literal("whatsapp"), v.literal("booking"), v.literal("both"))),
  searchConsoleCode: v.optional(v.string()),
  structuredData: v.optional(v.boolean()),
  /** Shows the Search link in the header and mobile menu. On unless switched off. */
  searchEnabled: v.optional(v.boolean()),
});

export const footerColumn = v.object({
  title: v.string(),
  links: v.array(v.object({ label: v.string(), href: v.string() })),
});

export default defineSchema({
  cmsMembers: defineTable({
    email: v.string(),
    name: v.string(),
    role: cmsRole,
    status: v.union(v.literal("Active"), v.literal("Disabled")),
    addedBy: v.string(),
    createdAt: v.number(),
    lastSeenAt: v.optional(v.number()),
    inviteExpiresAt: v.optional(v.number()),
    /** CMS areas this member may change. Empty or missing means every area. */
    sections: v.optional(v.array(v.string())),
  }).index("by_email", ["email"]),

  /** Every repeatable piece of content: team, experiences, events, articles… */
  entries: defineTable({
    collection: v.string(),
    slug: v.string(),
    title: v.string(),
    status: entryStatus,
    order: v.number(),
    data: v.any(),
    publishAt: v.optional(v.number()),
    unpublishAt: v.optional(v.number()),
    publishedAt: v.optional(v.number()),
    scheduledJob: v.optional(v.id("_scheduled_functions")),
    unpublishJob: v.optional(v.id("_scheduled_functions")),
    previewToken: v.optional(v.string()),
    /** Changes an Editor submitted to a live entry, waiting for an Owner. */
    pending: v.optional(
      v.object({ title: v.string(), data: v.any(), submittedBy: v.string(), submittedAt: v.number() }),
    ),
    createdAt: v.number(),
    createdBy: v.string(),
    updatedAt: v.number(),
    updatedBy: v.string(),
    deletedAt: v.optional(v.number()),
    deletedBy: v.optional(v.string()),
  })
    .index("by_collection_order", ["collection", "order"])
    .index("by_collection_slug", ["collection", "slug"])
    .index("by_collection_status", ["collection", "status"])
    .index("by_status", ["status"])
    .index("by_deleted_at", ["deletedAt"])
    .index("by_preview_token", ["previewToken"]),
  entryRevisions: defineTable({
    entryId: v.id("entries"),
    title: v.string(),
    slug: v.string(),
    status: entryStatus,
    data: v.any(),
    savedAt: v.number(),
    savedBy: v.string(),
  }).index("by_entry", ["entryId", "savedAt"]),
  collectionState: defineTable({
    collection: v.string(),
    seededAt: v.number(),
    seededBy: v.string(),
    /** Seeds added to the code after the first import that have since been added too. */
    lateSeeds: v.optional(v.array(v.string())),
  }).index("by_collection", ["collection"]),

  /** Short-lived "someone is editing this" markers. */
  locks: defineTable({
    resource: v.string(),
    email: v.string(),
    name: v.string(),
    at: v.number(),
  }).index("by_resource", ["resource"]),

  /** Saved versions of settings, design, partners, forms and redirects. */
  settingsRevisions: defineTable({
    kind: v.string(),
    refId: v.optional(v.string()),
    label: v.string(),
    snapshot: v.any(),
    savedAt: v.number(),
    savedBy: v.string(),
  }).index("by_kind", ["kind", "refId", "savedAt"]),

  /** Workspace-wide settings that are not part of the visible design. */
  cmsSettings: defineTable({
    key: v.literal("global"),
    requireApproval: v.boolean(),
    enquiryRetentionMonths: v.number(),
    registrationRetentionMonths: v.number(),
    /** How long to keep unsubscribed or unconfirmed subscribers. 0 means never remove. */
    subscriberRetentionMonths: v.optional(v.number()),
    /** How long to keep the email and message delivery logs. */
    emailLogRetentionMonths: v.optional(v.number()),
    /** How long to keep anonymous cookie choices. */
    cookieConsentRetentionMonths: v.optional(v.number()),
    /** How long to keep anonymous daily visit counts. */
    analyticsRetentionMonths: v.optional(v.number()),
    /** Names the team gives to the goals counted on the website. */
    goalLabels: v.optional(v.array(v.object({ goal: v.string(), label: v.string() }))),
    analyticsEnabled: v.boolean(),
    cookieNoticeEnabled: v.boolean(),
    cookieNoticeText: v.string(),
    seoDefaultDescription: v.string(),
    seoDefaultImage: v.optional(v.string()),
    organizationLegalName: v.string(),
    footerColumns: v.array(footerColumn),
    updatedAt: v.number(),
    updatedBy: v.string(),
  }).index("by_key", ["key"]),

  redirects: defineTable({
    from: v.string(),
    to: v.string(),
    permanent: v.boolean(),
    note: v.optional(v.string()),
    hits: v.number(),
    lastHitAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedBy: v.string(),
  }).index("by_from", ["from"]),

  forms: defineTable({
    key: v.string(),
    title: v.string(),
    intro: v.optional(v.string()),
    submitLabel: v.string(),
    successTitle: v.string(),
    successMessage: v.string(),
    consentText: v.string(),
    fields: v.array(formField),
    /** Sends a reply to the person who wrote, using the subject and body below. */
    autoReplyEnabled: v.optional(v.boolean()),
    autoReplySubject: v.optional(v.string()),
    autoReplyBody: v.optional(v.string()),
    updatedAt: v.number(),
    updatedBy: v.string(),
  }).index("by_key", ["key"]),

  enquiryNotes: defineTable({
    enquiryId: v.id("enquiries"),
    kind: v.union(v.literal("note"), v.literal("change"), v.literal("email")),
    body: v.string(),
    author: v.string(),
    createdAt: v.number(),
  }).index("by_enquiry", ["enquiryId", "createdAt"]),
  replyTemplates: defineTable({
    name: v.string(),
    subject: v.string(),
    body: v.string(),
    updatedAt: v.number(),
    updatedBy: v.string(),
  }),

  registrations: defineTable({
    eventId: v.id("entries"),
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    organisation: v.optional(v.string()),
    status: v.union(v.literal("Confirmed"), v.literal("Waitlist"), v.literal("Cancelled")),
    code: v.string(),
    /** Ticket type chosen, with its price at the time of registering. */
    ticket: v.optional(v.string()),
    ticketPrice: v.optional(v.string()),
    paymentStatus: v.optional(v.union(v.literal("Free"), v.literal("Unpaid"), v.literal("Paid"))),
    /** The latest online payment reference for this ticket (Paystack). */
    paymentRef: v.optional(v.string()),
    paidAt: v.optional(v.number()),
    checkedInAt: v.optional(v.number()),
    /** When the event reminder email went to this guest. */
    reminderSentAt: v.optional(v.number()),
    /** When an SMS or WhatsApp reminder went to this guest. */
    smsReminderSentAt: v.optional(v.number()),
    consentAt: v.number(),
    consentText: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_event", ["eventId", "createdAt"])
    .index("by_event_email", ["eventId", "email"])
    .index("by_email", ["email"])
    .index("by_code", ["code"])
    .index("by_payment_ref", ["paymentRef"])
    .index("by_created_at", ["createdAt"]),

  /** Live event numbers sent from GatherOS, keyed by the event's GatherOS code. */
  eventLive: defineTable({
    code: v.string(),
    title: v.optional(v.string()),
    startsAt: v.optional(v.number()),
    capacity: v.optional(v.number()),
    confirmed: v.number(),
    waitlisted: v.number(),
    checkedIn: v.number(),
    ticketsSold: v.number(),
    registrationOpen: v.optional(v.boolean()),
    updatedAt: v.number(),
  }).index("by_code", ["code"]),

  campaigns: defineTable({
    subject: v.string(),
    preheader: v.optional(v.string()),
    body: v.string(),
    /** Who receives it: empty for all subscribers, or the sign-up source to match. */
    audience: v.optional(v.string()),
    scheduledAt: v.optional(v.number()),
    status: v.union(v.literal("Draft"), v.literal("Sending"), v.literal("Sent"), v.literal("Failed")),
    recipients: v.optional(v.number()),
    sentCount: v.optional(v.number()),
    failedCount: v.optional(v.number()),
    error: v.optional(v.string()),
    sentAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
    updatedBy: v.string(),
  }).index("by_updated_at", ["updatedAt"]),

  /** Anonymous, cookie-free page view counts, one row per day and path. */
  pageViews: defineTable({
    day: v.string(),
    path: v.string(),
    views: v.number(),
  })
    .index("by_day_path", ["day", "path"])
    .index("by_day", ["day"]),
  /** Anonymous counts of actions that matter (WhatsApp, call, email, booking, start a project, register), per day and page. */
  goalEvents: defineTable({
    day: v.string(),
    goal: v.string(),
    path: v.string(),
    count: v.number(),
  })
    .index("by_day_goal_path", ["day", "goal", "path"])
    .index("by_day", ["day"]),
  trafficSources: defineTable({
    day: v.string(),
    source: v.string(),
    views: v.number(),
  })
    .index("by_day_source", ["day", "source"])
    .index("by_day", ["day"]),
  counters: defineTable({
    key: v.string(),
    count: v.number(),
  }).index("by_key", ["key"]),
  partners: defineTable({
    name: v.string(),
    tier: partnerTier,
    logo: v.optional(v.string()),
    url: v.optional(v.string()),
    description: v.optional(v.string()),
    order: v.number(),
    published: v.boolean(),
    featured: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
    updatedBy: v.string(),
    deletedAt: v.optional(v.number()),
    deletedBy: v.optional(v.string()),
  })
    .index("by_order", ["order"])
    .index("by_published", ["published"]),
  partnerSettings: defineTable({
    key: v.literal("global"),
    enabled: v.boolean(),
    eyebrow: v.string(),
    heading: v.string(),
    intro: v.string(),
    speedSeconds: v.number(),
    direction: v.union(v.literal("left"), v.literal("right")),
    pauseOnHover: v.boolean(),
    grayscale: v.boolean(),
    showTier: v.boolean(),
    updatedAt: v.number(),
    updatedBy: v.string(),
  }).index("by_key", ["key"]),
  siteSettings: defineTable({
    key: v.literal("global"),
    companyName: v.string(),
    tagline: v.string(),
    email: v.string(),
    partnershipsEmail: v.optional(v.string()),
    whatsappNumber: v.optional(v.string()),
    bookingUrl: v.optional(v.string()),
    streetAddress: v.optional(v.string()),
    phone: v.string(),
    location: v.string(),
    hours: v.string(),
    socials: v.array(v.object({ label: v.string(), href: v.string() })),
    announcementEnabled: v.boolean(),
    announcementText: v.string(),
    announcementHref: v.string(),
    announcementLabel: v.string(),
    newsletterEnabled: v.boolean(),
    newsletterHeading: v.string(),
    newsletterCopy: v.string(),
    newsletterSuccess: v.string(),
    extras: v.optional(siteExtras),
    updatedAt: v.number(),
    updatedBy: v.string(),
  }).index("by_key", ["key"]),
  mediaAssets: defineTable({
    storageId: v.id("_storage"),
    name: v.string(),
    kind: v.union(v.literal("image"), v.literal("video"), v.literal("document")),
    mimeType: v.string(),
    size: v.number(),
    altText: v.optional(v.string()),
    folder: v.optional(v.string()),
    width: v.optional(v.number()),
    height: v.optional(v.number()),
    focalX: v.optional(v.number()),
    focalY: v.optional(v.number()),
    createdAt: v.number(),
    uploadedBy: v.string(),
    deletedAt: v.optional(v.number()),
    deletedBy: v.optional(v.string()),
  })
    .index("by_created_at", ["createdAt"])
    .index("by_storage_id", ["storageId"]),
  activity: defineTable({
    action: v.string(),
    entity: v.string(),
    title: v.string(),
    actor: v.string(),
    detail: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_created_at", ["createdAt"]),
  revisions: defineTable({
    recordId: v.string(),
    title: v.string(),
    status: cmsStatus,
    content: cmsPageContent,
    savedAt: v.number(),
    savedBy: v.string(),
  })
    .index("by_record_id", ["recordId"])
    .index("by_saved_at", ["savedAt"]),
  subscribers: defineTable({
    email: v.string(),
    source: v.string(),
    /** Pending = waiting for the person to click the link in the confirmation email. */
    status: v.union(v.literal("Pending"), v.literal("Subscribed"), v.literal("Unsubscribed")),
    createdAt: v.number(),
    updatedAt: v.number(),
    consentAt: v.optional(v.number()),
    consentText: v.optional(v.string()),
    unsubscribeToken: v.optional(v.string()),
    confirmToken: v.optional(v.string()),
    confirmedAt: v.optional(v.number()),
  })
    .index("by_email", ["email"])
    .index("by_created_at", ["createdAt"])
    .index("by_unsubscribe_token", ["unsubscribeToken"])
    .index("by_confirm_token", ["confirmToken"]),

  /** Every email the site tries to send, so the team can see what arrived and what failed. */
  emailLog: defineTable({
    to: v.string(),
    subject: v.string(),
    kind: v.string(),
    status: v.union(v.literal("sent"), v.literal("failed")),
    error: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_created_at", ["createdAt"]),

  /** Cookie choices made by visitors on the public website. No personal details are kept. */
  cookieConsents: defineTable({
    analytics: v.boolean(),
    chat: v.boolean(),
    sourcePath: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_created_at", ["createdAt"]),
  /** Editorial board: tasks for the website team. */
  cmsTasks: defineTable({
    title: v.string(),
    notes: v.optional(v.string()),
    status: v.union(v.literal("To do"), v.literal("In progress"), v.literal("Review"), v.literal("Done")),
    priority: v.union(v.literal("Low"), v.literal("Normal"), v.literal("High")),
    assignee: v.optional(v.string()),
    dueDate: v.optional(v.string()),
    link: v.optional(v.string()),
    order: v.number(),
    createdAt: v.number(),
    createdBy: v.string(),
    updatedAt: v.number(),
    updatedBy: v.string(),
  }).index("by_status", ["status", "order"]),
  /** Page-builder sections saved for reuse on other pages. */
  savedSections: defineTable({
    name: v.string(),
    block: pageBlock,
    createdAt: v.number(),
    createdBy: v.string(),
  }).index("by_created_at", ["createdAt"]),
  cmsRecords: defineTable({
    recordId: v.string(),
    slug: v.optional(v.string()),
    title: v.string(),
    type: v.string(),
    status: cmsStatus,
    updated: v.string(),
    updatedAt: v.number(),
    updatedBy: v.string(),
    attribution: v.optional(v.string()),
    summary: v.optional(v.string()),
    content: cmsPageContent,
    deletedAt: v.optional(v.number()),
    deletedBy: v.optional(v.string()),
  })
    .index("by_record_id", ["recordId"])
    .index("by_slug", ["slug"])
    .index("by_status", ["status"]),
  cmsDesign: defineTable({
    key: v.literal("global"),
    settings: cmsDesign,
    updatedAt: v.number(),
    updatedBy: v.string(),
  }).index("by_key", ["key"]),
  enquiries: defineTable({
    kind: v.union(v.literal("project"), v.literal("partnership"), v.literal("collaborator"), v.literal("application"), v.literal("complaint"), v.literal("privacy")),
    name: v.string(),
    organisation: v.optional(v.string()),
    email: v.string(),
    phone: v.optional(v.string()),
    type: v.optional(v.string()),
    location: v.optional(v.string()),
    timeframe: v.optional(v.string()),
    audience: v.optional(v.string()),
    platform: v.optional(v.string()),
    area: v.optional(v.string()),
    portfolio: v.optional(v.string()),
    summary: v.optional(v.string()),
    message: v.string(),
    consent: v.literal(true),
    consentText: v.optional(v.string()),
    status: v.union(v.literal("New"), v.literal("In progress"), v.literal("Closed")),
    stage: v.optional(enquiryStage),
    ownerEmail: v.optional(v.string()),
    followUpAt: v.optional(v.number()),
    tags: v.optional(v.array(v.string())),
    estimatedValue: v.optional(v.number()),
    answers: v.optional(v.array(v.object({ label: v.string(), value: v.string() }))),
    opportunity: v.optional(v.string()),
    /** The opportunity's title when the application was sent. */
    opportunityTitle: v.optional(v.string()),
    /** Applications only: where the application is in the review, and the reviewers' score out of 5. */
    reviewStage: v.optional(applicationStage),
    rating: v.optional(v.number()),
    /** Applications only: the interview time, joining link and notes sent to the applicant. */
    interviewAt: v.optional(v.number()),
    interviewLink: v.optional(v.string()),
    interviewNotes: v.optional(v.string()),
    sourcePath: v.optional(v.string()),
    /** The first page this visitor opened in the visit that led to the enquiry. */
    landingPath: v.optional(v.string()),
    utmSource: v.optional(v.string()),
    utmMedium: v.optional(v.string()),
    utmCampaign: v.optional(v.string()),
    /** Files sent with the form, such as a CV or a brief. */
    attachments: v.optional(v.array(v.object({ label: v.string(), fileName: v.string(), storageId: v.id("_storage"), contentType: v.optional(v.string()), size: v.optional(v.number()) }))),
    lastActivityAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_created_at", ["createdAt"])
    .index("by_email", ["email"])
    .index("by_kind", ["kind", "createdAt"]),

  /** Files uploaded from a public form but not yet attached to an enquiry; removed after a few hours. */
  enquiryUploads: defineTable({
    storageId: v.id("_storage"),
    createdAt: v.number(),
  })
    .index("by_storage", ["storageId"])
    .index("by_created_at", ["createdAt"]),

  /** The connection with the Knowledge Hub and GatherOS (see tgc.ts). */
  tgcSettings: defineTable({
    key: v.string(),
    secret: v.optional(v.string()),
    peers: v.array(v.object({ name: v.string(), url: v.string(), connectedAt: v.optional(v.number()), lastSeenAt: v.optional(v.number()) })),
  }).index("by_key", ["key"]),
  tgcOutbox: defineTable({
    msgId: v.string(),
    to: v.string(),
    type: v.string(),
    payload: v.any(),
    status: v.union(v.literal("pending"), v.literal("sent"), v.literal("failed")),
    attempts: v.number(),
    nextAt: v.number(),
    lastError: v.optional(v.string()),
    createdAt: v.number(),
    sentAt: v.optional(v.number()),
  }).index("by_status_next", ["status", "nextAt"]),
  tgcInbox: defineTable({
    msgId: v.string(),
    from: v.string(),
    type: v.string(),
    receivedAt: v.number(),
    status: v.union(v.literal("done"), v.literal("failed")),
    error: v.optional(v.string()),
  }).index("by_msg", ["msgId"]),

  /** Deliveries, opens, clicks, bounces, complaints and unsubscribes for each newsletter. */
  campaignEvents: defineTable({
    campaignId: v.id("campaigns"),
    email: v.string(),
    type: v.union(v.literal("delivered"), v.literal("opened"), v.literal("clicked"), v.literal("bounced"), v.literal("complained"), v.literal("unsubscribed")),
    url: v.optional(v.string()),
    detail: v.optional(v.string()),
    at: v.number(),
  })
    .index("by_campaign", ["campaignId", "at"])
    .index("by_campaign_email", ["campaignId", "email"])
    .index("by_type", ["type", "at"]),

  /** Website addresses visitors asked for that do not exist. Used to suggest redirects. */
  notFound: defineTable({
    path: v.string(),
    hits: v.number(),
    firstAt: v.number(),
    lastAt: v.number(),
  })
    .index("by_path", ["path"])
    .index("by_last_at", ["lastAt"]),

  /** Problems reported by the public website, grouped by page and message. */
  errorLog: defineTable({
    path: v.string(),
    message: v.string(),
    stack: v.optional(v.string()),
    source: v.string(),
    digest: v.optional(v.string()),
    userAgent: v.optional(v.string()),
    count: v.number(),
    firstAt: v.number(),
    lastAt: v.number(),
    status: v.union(v.literal("New"), v.literal("Solved")),
    resolvedBy: v.optional(v.string()),
    resolvedAt: v.optional(v.number()),
  }).index("by_last_at", ["lastAt"]),

  /** Results of the regular check that the website is up. */
  uptimeChecks: defineTable({
    at: v.number(),
    ok: v.boolean(),
    status: v.optional(v.number()),
    ms: v.number(),
    error: v.optional(v.string()),
  }).index("by_at", ["at"]),
  uptimeState: defineTable({
    key: v.literal("main"),
    up: v.boolean(),
    since: v.number(),
    lastStatus: v.optional(v.number()),
    lastMs: v.number(),
    lastCheckedAt: v.number(),
    lastAlertAt: v.optional(v.number()),
  }).index("by_key", ["key"]),

  /** Text messages and WhatsApp reminders sent through the message service. */
  messageLog: defineTable({
    to: v.string(),
    channel: v.union(v.literal("sms"), v.literal("whatsapp")),
    kind: v.string(),
    body: v.string(),
    status: v.union(v.literal("sent"), v.literal("failed")),
    error: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_created_at", ["createdAt"]),

  /** Result of the latest live sitemap check. */
  sitemapStatus: defineTable({
    key: v.literal("main"),
    checkedAt: v.number(),
    ok: v.boolean(),
    status: v.optional(v.number()),
    urlCount: v.optional(v.number()),
    ms: v.number(),
    error: v.optional(v.string()),
  }).index("by_key", ["key"]),
  /** Search, sharing, verification, analytics tags and the list of platforms the company owns. */
  seoSettings: defineTable({
    key: v.literal("global"),
    indexable: v.boolean(),
    defaultTitle: v.string(),
    defaultDescription: v.string(),
    shareImage: v.optional(v.string()),
    twitterHandle: v.string(),
    locale: v.string(),
    structuredData: v.boolean(),
    sitemapEnabled: v.boolean(),
    robotsExtra: v.string(),
    googleVerification: v.string(),
    bingVerification: v.string(),
    yandexVerification: v.string(),
    pinterestVerification: v.string(),
    facebookVerification: v.string(),
    ga4Id: v.string(),
    gtmId: v.string(),
    metaPixelId: v.string(),
    linkedinPartnerId: v.string(),
    tiktokPixelId: v.string(),
    clarityId: v.string(),
    platforms: v.array(v.object({ name: v.string(), url: v.string(), kind: v.string(), note: v.optional(v.string()) })),
    updatedAt: v.number(),
    updatedBy: v.string(),
  }).index("by_key", ["key"]),
});