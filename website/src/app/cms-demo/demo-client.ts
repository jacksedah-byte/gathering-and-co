"use client";

/**
 * A stand-in for the Convex client so the CMS can be explored with sample data.
 * Everything lives in memory: changes show up straight away and vanish on reload.
 */
import { getFunctionName } from "convex/server";
import { COLLECTIONS, slugify } from "../../../convex/collections";
import { DEFAULT_FORMS, FORM_KEYS } from "../../../convex/formDefaults";
import { DEFAULT_FOOTER_COLUMNS } from "../../../convex/siteDefaults";

type Row = Record<string, unknown>;
const H = 3_600_000;
const D = 86_400_000;

const img = (a: string, b: string, label = "") => `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='800' height='600'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs><rect width='800' height='600' fill='url(#g)'/><circle cx='600' cy='170' r='80' fill='rgba(255,255,255,.28)'/><path d='M0 600 L280 340 L480 480 L640 360 L800 500 L800 600Z' fill='rgba(0,0,0,.18)'/><text x='40' y='560' font-family='Arial' font-size='34' font-weight='700' fill='rgba(255,255,255,.85)'>${label}</text></svg>`,
)}`;
const PALETTE = [["#1f3954", "#33cc7a"], ["#2c4c6e", "#9cc0e6"], ["#33cc7a", "#1f3954"], ["#112236", "#5f6e80"]];

export function createDemoStore(viewerEmail: string) {
  const now = Date.now();
  const me = viewerEmail;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());

  /* ---------------- sample data ---------------- */

  const EVENT_SAMPLES = [
    { slug: "nairobi-youth-summit-2027", title: "Nairobi Youth Summit 2027", data: { startsAt: now + 40 * D, endsAt: now + 41 * D, venue: "KICC", city: "Nairobi", format: "In person", summary: "Two days of conversations with 400 young leaders from across the region.", description: "## Why we gather\n\nThe summit brings together **young leaders**, policymakers and partners.\n\n- Keynotes\n- Workshops\n- Networking dinner", registration: "On this site", capacity: 400, waitlist: true, programme: [{ time: "09:00", title: "Opening and welcome" }, { time: "10:30", title: "Panel: Africa's next decade" }] } },
    { slug: "culture-and-conversation", title: "Culture & Conversation evening", data: { startsAt: now + 12 * D, venue: "The Alchemist", city: "Nairobi", format: "In person", summary: "An evening of music, food and honest conversation.", registration: "On this site", capacity: 80, waitlist: true } },
    { slug: "partners-breakfast", title: "Partners' breakfast", data: { startsAt: now - 6 * D, venue: "Villa Rosa Kempinski", city: "Nairobi", format: "In person", summary: "A morning with the people who make our work possible.", registration: "Invitation only" } },
  ];
  const GENERIC: Record<string, { slug: string; title: string; data: Row }[]> = {
    events: EVENT_SAMPLES,
    speakers: [{ slug: "wanjiru-kamau", title: "Wanjiru Kamau", data: { role: "Founder, Youth Policy Lab" } }, { slug: "ochieng-otieno", title: "Ochieng Otieno", data: { role: "Creative director" } }],
    galleries: [{ slug: "summit-2026", title: "Youth Summit 2026", data: { date: "2026-03-14", photoConsent: true } }, { slug: "breakfast-2026", title: "Partners' breakfast 2026", data: { date: "2026-10-02", photoConsent: true } }],
    insights: [{ slug: "purpose-before-production", title: "Why purpose comes before production", data: { category: "Perspectives", excerpt: "Every gathering starts with a reason. Here is how we find it." } }, { slug: "the-art-of-the-welcome", title: "The art of the welcome", data: { category: "Craft", excerpt: "The first five minutes decide how people feel about the next five hours." } }, { slug: "planning-a-summit", title: "Planning a summit in 90 days", data: { category: "Guides", excerpt: "A realistic timeline for a 400-person gathering." } }],
    testimonials: [{ slug: "amina-w", title: "Amina Wanjiru", data: { quote: "They understood what we wanted people to leave with, then built everything around it.", role: "Programme lead", organisation: "Kenya Youth Forum", permission: true } }],
    packages: [{ slug: "headline", title: "Headline partner", data: { price: "From KES 2,500,000", benefits: ["Naming rights", "Speaking slot", "10 guest passes"] } }, { slug: "supporting", title: "Supporting partner", data: { price: "From KES 750,000", benefits: ["Logo on stage and print", "4 guest passes"] } }],
    downloads: [{ slug: "capability-statement", title: "Capability statement", data: { summary: "Who we are and how we work (PDF)." } }, { slug: "sponsorship-prospectus", title: "Sponsorship prospectus 2027", data: { summary: "Partnership packages for the 2027 season." } }],
    press: [{ slug: "summit-announcement", title: "The Gathering & Co. announces the Nairobi Youth Summit", data: { date: "2026-10-20", outlet: "Press release" } }],
    opportunities: [{ slug: "event-producer", title: "Freelance event producer", data: { type: "Freelance", location: "Nairobi" } }],
    faqs: [{ slug: "lead-time", title: "How far in advance should we get in touch?", data: { topic: "Working with us", answer: "Ideally three to six months for a large event, but we can move faster." } }, { slug: "outside-nairobi", title: "Do you work outside Nairobi?", data: { topic: "Working with us", answer: "Yes, across Kenya and the region." } }],
  };

  const entries: Row[] = [];
  for (const key of Object.keys(COLLECTIONS)) {
    const def = COLLECTIONS[key as keyof typeof COLLECTIONS];
    const source = def.seeds.length ? def.seeds.map((seed) => ({ slug: seed.slug, title: seed.title, data: seed.data as Row })) : GENERIC[key] ?? [];
    source.forEach((seed, index) => {
      const statuses = ["Published", "Published", "Draft", "Published", "Review", "Published"];
      const status = key === "insights" && index === 2 ? "Scheduled" : statuses[index % statuses.length];
      const [a, b] = PALETTE[index % PALETTE.length];
      const imageKey = def.fields.find((field) => field.type === "image")?.key;
      entries.push({
        id: `${key}-${index}`,
        collection: key,
        title: seed.title,
        slug: seed.slug,
        status,
        order: index + 1,
        data: { ...(imageKey ? { [imageKey]: img(a, b, seed.title.slice(0, 26).replace(/[<&>]/g, "")) } : {}), ...seed.data },
        publishAt: status === "Scheduled" ? now + 3 * D : undefined,
        previewToken: null,
        pending: key === "experiences" && index === 1 ? { title: seed.title, data: seed.data, submittedBy: "marvin@thegatheringandco.online", submittedAt: now - 2 * H } : null,
        createdAt: now - (40 - index) * D,
        createdBy: me,
        updatedAt: now - index * 7 * H,
        updatedBy: index % 2 ? "marvin@thegatheringandco.online" : me,
        revisions: [{ id: `rv-${key}-${index}`, title: seed.title, status: "Published", savedAt: now - 5 * D, savedBy: me }],
      });
    });
  }

  let enquiries: Row[] = [
    { _id: "e1", kind: "project", name: "Amina Wanjiru", organisation: "Kenya Youth Forum", email: "amina@example.org", phone: "+254 712 000 000", type: "Conference", timeframe: "March 2027", audience: "400 delegates", message: "We are planning a two-day youth leadership summit in Nairobi and would love your help with programme design and production.", status: "New", stage: "New", createdAt: now - 3 * H, consent: true, consentText: "I agree to be contacted about this enquiry.", tags: ["summit"], sourcePath: "/start-a-project", utmSource: "linkedin" },
    { _id: "e2", kind: "partnership", name: "David Otieno", organisation: "Safari Bank", email: "david@example.com", message: "We'd like to explore sponsoring your next platform and hosting a breakfast for our clients.", status: "In progress", stage: "Meeting booked", estimatedValue: 2500000, followUpAt: now + 6 * H, createdAt: now - 4 * D, consent: true, ownerEmail: me, tags: ["sponsor"] },
    { _id: "e3", kind: "project", name: "Grace Mutua", organisation: "Ministry of ICT", email: "grace@example.go.ke", message: "Policy roundtable for 60 guests in February.", status: "In progress", stage: "Proposal sent", estimatedValue: 4800000, createdAt: now - 9 * D, consent: true },
    { _id: "e4", kind: "collaborator", name: "Brian Kamau", email: "brian@example.com", message: "Event photographer, five years' experience, would love to collaborate.", status: "In progress", stage: "Contacted", createdAt: now - 2 * D, consent: true, portfolio: "https://example.com" },
    { _id: "e5", kind: "project", name: "Lucy Achieng", organisation: "Arts Council", email: "lucy@example.com", message: "A cultural evening for 150 guests.", status: "Closed", stage: "Won", estimatedValue: 1200000, createdAt: now - 30 * D, consent: true },
  ];
  let notes: Row[] = [
    { _id: "n1", enquiryId: "e1", kind: "note", body: "Called Amina. Budget around KES 3M, decision by end of month.", author: me, createdAt: now - H },
    { _id: "n2", enquiryId: "e1", kind: "change", body: "Stage set to New", author: me, createdAt: now - 2 * H },
  ];
  let templates: Row[] = [{ _id: "t1", name: "First reply", subject: "Thank you, {name}", body: "Hi {name},\n\nThank you for getting in touch with The Gathering & Co. We'd love to hear more.\n\nWarm regards,\n{sender}" }];
  let subscribers: Row[] = Array.from({ length: 14 }, (_, i) => ({ _id: `s${i}`, email: `subscriber${i + 1}@example.com`, source: "Website footer", status: i % 6 === 5 ? "Unsubscribed" : "Subscribed", createdAt: now - i * 4 * D, updatedAt: now, consentAt: now - i * 4 * D, consentText: "I agree to receive updates." }));
  const activity: Row[] = [["Published", "Event", "Nairobi Youth Summit 2027"], ["Updated", "Team member", "Marvin Dennis Omondi Oyoo"], ["Moved", "Enquiry", "David Otieno"], ["Uploaded", "Media", "summit-stage.jpg"], ["Submitted for review", "Article", "Why purpose comes before production"], ["Created", "Redirect", "/summit"]].map(([action, entity, title], i) => ({ _id: `a${i}`, action, entity, title, actor: i % 2 ? "marvin@thegatheringandco.online" : me, createdAt: now - i * 3 * H }));
  let registrations: Row[] = ["Wanjiku Kariuki", "Ochieng Odhiambo", "Fatma Hassan", "Kevin Mwangi", "Njeri Ndungu", "Peter Kiprop", "Halima Abdi", "Samuel Kiptoo"].map((name, i) => ({ _id: `r${i}`, eventId: i < 6 ? "events-0" : "events-1", name, email: `${name.split(" ")[0].toLowerCase()}@example.com`, organisation: i % 2 ? "Strathmore University" : undefined, status: i === 5 ? "Waitlist" : "Confirmed", code: `GC${1000 + i}`, checkedInAt: i < 2 ? now - H : undefined, createdAt: now - i * D, updatedAt: now }));
  let campaigns: Row[] = [
    { _id: "c1", subject: "Highlights from the Youth Summit", preheader: "Photos, thank-yous and what's next", body: "Hello friends,\n\nWhat a week. **Thank you** to everyone who joined us.\n\n[See the photos](https://thegatheringandco.online/gallery)", status: "Sent", recipients: 12, sentCount: 12, sentAt: now - 20 * D, createdAt: now - 21 * D, updatedAt: now - 20 * D, updatedBy: me },
    { _id: "c2", subject: "Save the date: Culture & Conversation", body: "Hello friends,\n\nWe're hosting an evening of music, food and conversation.", status: "Draft", createdAt: now - D, updatedAt: now - H, updatedBy: "marvin@thegatheringandco.online" },
  ];
  let redirects: Row[] = [
    { _id: "rd1", from: "/summit", to: "/events/nairobi-youth-summit-2027", permanent: false, note: "Printed on the 2027 flyer", hits: 312, lastHitAt: now - H, createdAt: now - 10 * D, updatedBy: me },
    { _id: "rd2", from: "/projects", to: "/experiences", permanent: true, hits: 41, createdAt: now - 30 * D, updatedBy: me },
  ];
  let bin: Row[] = [
    { kind: "entry", id: "b1", title: "Old FAQ about tickets", type: "FAQ", deletedAt: now - 2 * D, deletedBy: me, purgeAt: now + 28 * D },
    { kind: "media", id: "b2", title: "blurry-photo.jpg", type: "Media", deletedAt: now - 5 * D, deletedBy: "marvin@thegatheringandco.online", purgeAt: now + 25 * D },
  ];
  let members: Row[] = [
    { _id: "m1", email: "marvin@thegatheringandco.online", name: "Marvin Oyoo", role: "Editor", status: "Active", addedBy: me, createdAt: now - 60 * D, lastSeenAt: now - 3 * H, sections: ["events", "registrations", "media"] },
    { _id: "m2", email: "comms@thegatheringandco.online", name: "Comms intern", role: "Viewer", status: "Active", addedBy: me, createdAt: now - 6 * D },
  ];
  const media: Row[] = ["summit-stage.jpg", "team-portrait.jpg", "partner-logo.png", "capability-statement.pdf", "breakfast-01.jpg", "panel-discussion.jpg", "promo-film.mp4", "venue-walkthrough.jpg", "audience.jpg", "media-kit.pdf"].map((name, i) => {
    const kind = name.endsWith(".pdf") ? "document" : name.endsWith(".mp4") ? "video" : "image";
    const [a, b] = PALETTE[i % PALETTE.length];
    return { _id: `ma${i}`, storageId: `st${i}`, name, kind, mimeType: kind === "document" ? "application/pdf" : kind === "video" ? "video/mp4" : "image/webp", size: 240000 + i * 90000, altText: i % 3 === 0 ? undefined : "Speakers on stage at a Gathering & Co. event", folder: i < 4 ? "Summit 2026" : "Team", width: kind === "image" ? 2400 : undefined, height: kind === "image" ? 1600 : undefined, createdAt: now - i * D, uploadedBy: me, url: kind === "image" ? img(a, b) : "" };
  });
  let settings: Row = { requireApproval: true, enquiryRetentionMonths: 24, registrationRetentionMonths: 12, analyticsEnabled: true, cookieNoticeEnabled: false, cookieNoticeText: "We count visits anonymously and don't use advertising cookies.", seoDefaultDescription: "Purposeful gatherings, events and experiences across Africa.", organizationLegalName: "The Gathering & Co.", footerColumns: DEFAULT_FOOTER_COLUMNS, seoDefaultImageUrl: null };
  let site: Row = { key: "global", companyName: "The Gathering & Co.", tagline: "Purposeful gatherings", email: "info@thegatheringandco.online", partnershipsEmail: "partnerships@thegatheringandco.online", phone: "", location: "Nairobi, Kenya", hours: "Monday to Friday, 9am to 5pm", socials: [], announcementEnabled: false, announcementText: "", announcementHref: "", newsletterEnabled: true };
  const forms: Record<string, Row> = Object.fromEntries(FORM_KEYS.map((key) => [key, { key, customised: false, updatedAt: null, updatedBy: null, form: DEFAULT_FORMS[key] }]));
  let records: Row[] = [
    { id: "home", title: "Homepage", type: "Page", status: "Published", updated: "Today", slug: "home" },
    { id: "our-story", title: "Our Story", type: "Page", status: "Published", updated: "Yesterday", slug: "our-story" },
    { id: "what-we-do", title: "What We Do", type: "Page", status: "Published", updated: "2 days ago", slug: "what-we-do" },
    { id: "start-a-project", title: "Start a Project", type: "Page", status: "Published", updated: "Last week", slug: "start-a-project" },
    { id: "privacy-policy", title: "Privacy Notice", type: "Page", status: "Draft", updated: "Last week", slug: "privacy-policy" },
  ];

  /* ---------------- reads ---------------- */

  const entryRow = (row: Row) => {
    const def = COLLECTIONS[row.collection as keyof typeof COLLECTIONS];
    const data = row.data as Row;
    const imageKey = def.fields.find((field) => field.type === "image")?.key;
    const thumb = imageKey && typeof data[imageKey] === "string" ? mediaUrl(String(data[imageKey])) : null;
    return { id: row.id, title: row.title, slug: row.slug, status: row.status, order: row.order, subtitle: def.subtitleField ? data[def.subtitleField] ?? null : null, publishAt: row.publishAt, unpublishAt: row.unpublishAt, updatedAt: row.updatedAt, updatedBy: row.updatedBy, hasPending: Boolean(row.pending), hasPreview: Boolean(row.previewToken), thumbnail: thumb, lockedBy: row.id === "events-1" ? { email: "marvin@thegatheringandco.online", name: "Marvin Oyoo" } : null, search: `${row.title} ${JSON.stringify(data)}`.toLowerCase() };
  };
  function mediaUrl(reference: string) {
    if (reference.startsWith("convex-media:")) return (media.find((asset) => `convex-media:${asset.storageId}` === reference)?.url as string) || img("#1f3954", "#33cc7a");
    return reference || null;
  }
  const stageOf = (row: Row) => (row.stage as string) ?? "New";

  const read = (name: string, args: Row): unknown => {
    switch (name) {
      case "content:overview": {
        const counts: Row = {};
        for (const key of Object.keys(COLLECTIONS)) {
          const rows = entries.filter((row) => row.collection === key);
          counts[key] = { total: rows.length, published: rows.filter((row) => row.status === "Published").length, drafts: rows.filter((row) => row.status === "Draft").length, review: rows.filter((row) => row.status === "Review").length, scheduled: rows.filter((row) => row.status === "Scheduled").length, pending: rows.filter((row) => row.pending).length };
        }
        return {
          counts,
          seeded: Object.keys(COLLECTIONS),
          review: [...entries.filter((row) => row.status === "Review").map((row) => ({ id: row.id, collection: row.collection, title: row.title, updatedAt: row.updatedAt, updatedBy: row.updatedBy, kind: "Review" })), ...entries.filter((row) => row.pending).map((row) => ({ id: row.id, collection: row.collection, title: row.title, updatedAt: (row.pending as Row).submittedAt, updatedBy: (row.pending as Row).submittedBy, kind: "Changes" }))],
          upcoming: entries.filter((row) => row.status === "Scheduled").map((row) => ({ id: row.id, collection: row.collection, title: row.title, at: row.publishAt, kind: "publish" })),
        };
      }
      case "content:listEntries": return entries.filter((row) => row.collection === args.collection).sort((a, b) => Number(a.order) - Number(b.order)).map(entryRow);
      case "content:getEntry": { const row = entries.find((item) => item.id === args.id); return row ? { ...row, revisions: row.revisions } : null; }
      case "content:referenceOptions": return entries.filter((row) => row.collection === args.collection).map((row) => ({ id: row.id, title: row.title, status: row.status }));
      case "cms:getMediaUrl": return mediaUrl(String(args.reference ?? args.value ?? args.storageId ?? ""));
      case "cms:listEnquiries": return [...enquiries].sort((a, b) => Number(b.createdAt) - Number(a.createdAt));
      case "cms:listSubscribers": return subscribers;
      case "cms:listActivity": return activity;
      case "cms:listMembers": return { rootEmails: [me], members };
      case "cms:listMediaAssets": return media;
      case "cms:listPartners": return [];
      case "cms:listRecords": return records;
      case "cms:getAdminSiteSettings": return site;
      case "cms:getAdminDesign": case "cms:getAdminPartnerSettings": case "cms:getPublishedPage": return null;
      case "crm:status": return { emailConfigured: false };
      case "crm:timeline": return notes.filter((note) => note.enquiryId === args.id).sort((a, b) => Number(b.createdAt) - Number(a.createdAt));
      case "crm:listTemplates": return templates;
      case "site:getAdminCmsSettings": return settings;
      case "site:analyticsSummary": {
        const days = Number(args.days ?? 30);
        const series = Array.from({ length: days }, (_, i) => ({ day: new Date(now - (days - 1 - i) * D).toISOString().slice(0, 10), views: Math.round(80 + 55 * Math.sin(i / 3) + i * 2.5), enquiries: i % 4 === 0 ? 2 : i % 3 === 0 ? 1 : 0 }));
        const totalViews = series.reduce((sum, day) => sum + day.views, 0);
        const totalEnquiries = series.reduce((sum, day) => sum + day.enquiries, 0);
        const pairs = (list: [string, number][]) => list.map(([label, count]) => ({ label, count }));
        return { days: series, totalViews, totalEnquiries, totalRegistrations: 64, conversion: totalEnquiries / Math.max(1, totalViews), topPages: pairs([["/", 1420], ["/what-we-do", 610], ["/events/nairobi-youth-summit-2027", 540], ["/experiences", 410], ["/our-team", 210]]), topSources: pairs([["google", 1300], ["linkedin", 640], ["direct", 520], ["instagram", 230]]), enquirySources: pairs([["website", 11], ["linkedin", 5], ["newsletter", 2]]), enquiryPages: pairs([["/start-a-project", 9], ["/contact", 6], ["/partnerships", 3]]) };
      }
      case "events:registrationSummary": return entries.filter((row) => row.collection === "events" && (row.data as Row).registration === "On this site").map((row) => {
        const list = registrations.filter((item) => item.eventId === row.id);
        const data = row.data as Row;
        return { id: row.id, title: row.title, status: row.status, startsAt: data.startsAt ?? null, capacity: data.capacity ?? null, confirmed: list.filter((item) => item.status === "Confirmed").length, waitlist: list.filter((item) => item.status === "Waitlist").length, checkedIn: list.filter((item) => item.checkedInAt).length };
      });
      case "events:listRegistrations": return registrations.filter((row) => row.eventId === args.eventId);
      case "newsletter:listCampaigns": return [...campaigns].sort((a, b) => Number(b.updatedAt) - Number(a.updatedAt));
      case "newsletter:status": return { emailConfigured: false, siteUrlConfigured: true, subscribed: subscribers.filter((row) => row.status === "Subscribed").length };
      case "forms:adminForms": return FORM_KEYS.map((key) => forms[key]);
      case "site:listRedirects": return redirects;
      case "site:listBin": return bin;
      case "site:listSettingsRevisions": return [];
      case "site:mediaUsage": return { st0: ["Event: Nairobi Youth Summit 2027", "Gallery: Youth Summit 2026"], st1: ["Team member: Jack Sedah Jr."] };
      case "site:publicConfig": return null;
      default: return undefined;
    }
  };

  /* ---------------- writes ---------------- */

  const write = (name: string, args: Row): unknown => {
    const t = Date.now();
    switch (name) {
      case "content:seedCollection": return { seeded: 0 };
      case "content:saveEntry": {
        const slug = String(args.slug || slugify(String(args.title)));
        const status = settings.requireApproval && false ? "Review" : args.status;
        if (args.id) {
          const row = entries.find((item) => item.id === args.id)!;
          (row.revisions as Row[]).unshift({ id: `rv-${t}`, title: row.title, status: row.status, savedAt: t, savedBy: me });
          Object.assign(row, { title: args.title, slug, status, data: args.data, publishAt: args.publishAt, unpublishAt: args.unpublishAt, updatedAt: t, updatedBy: me });
          return { id: row.id, slug, pending: false };
        }
        const id = `${args.collection}-${t}`;
        entries.push({ id, collection: args.collection, title: args.title, slug, status, order: entries.filter((row) => row.collection === args.collection).length + 1, data: args.data, publishAt: args.publishAt, previewToken: null, pending: null, createdAt: t, createdBy: me, updatedAt: t, updatedBy: me, revisions: [] });
        return { id, slug, pending: false };
      }
      case "content:setEntryStatus": { const row = entries.find((item) => item.id === args.id); if (row) Object.assign(row, { status: args.status, updatedAt: t, updatedBy: me }); return null; }
      case "content:duplicateEntry": { const row = entries.find((item) => item.id === args.id)!; const id = `${row.collection}-${t}`; entries.push({ ...row, id, title: `${row.title} (copy)`, slug: `${row.slug}-copy`, status: "Draft", pending: null, revisions: [], createdAt: t, updatedAt: t }); return id; }
      case "content:deleteEntry": { const index = entries.findIndex((item) => item.id === args.id); if (index >= 0) { const [row] = entries.splice(index, 1); bin = [{ kind: "entry", id: row.id, title: row.title, type: COLLECTIONS[row.collection as keyof typeof COLLECTIONS].singular, deletedAt: t, deletedBy: me, purgeAt: t + 30 * D, row }, ...bin]; } return null; }
      case "content:reorderEntries": (args.ids as string[]).forEach((id, index) => { const row = entries.find((item) => item.id === id); if (row) row.order = index + 1; }); return null;
      case "content:resolvePending": { const row = entries.find((item) => item.id === args.id); if (row) { if (args.approve && row.pending) Object.assign(row, { title: (row.pending as Row).title, data: (row.pending as Row).data }); row.pending = null; } return null; }
      case "content:restoreEntryRevision": return null;
      case "content:createPreviewLink": { const row = entries.find((item) => item.id === args.id); if (row) row.previewToken = Math.random().toString(16).slice(2).padEnd(32, "0"); return row?.previewToken; }
      case "content:revokePreviewLink": { const row = entries.find((item) => item.id === args.id); if (row) row.previewToken = null; return null; }
      case "content:heartbeat": return [];
      case "content:releaseLock": return null;
      case "crm:updateEnquiry": {
        const row = enquiries.find((item) => item._id === args.id);
        if (row) {
          const patch: Row = { ...args };
          delete patch.id;
          if (patch.stage && patch.stage !== row.stage) notes = [{ _id: `n${t}`, enquiryId: row._id, kind: "change", body: `Stage: ${stageOf(row)} → ${patch.stage}`, author: me, createdAt: t }, ...notes];
          for (const [key, value] of Object.entries(patch)) row[key] = value === null ? undefined : value;
        }
        enquiries = [...enquiries];
        return null;
      }
      case "crm:addNote": notes = [{ _id: `n${t}`, enquiryId: args.id, kind: "note", body: args.body, author: me, createdAt: t }, ...notes]; return null;
      case "crm:deleteNote": notes = notes.filter((note) => note._id !== args.id); return null;
      case "crm:saveTemplate": templates = [...templates, { _id: `t${t}`, name: args.name, subject: args.subject, body: args.body }]; return null;
      case "crm:deleteTemplate": templates = templates.filter((item) => item._id !== args.id); return null;
      case "crm:sendReply": throw new Error("Sending email is switched off in this preview.");
      case "cms:deleteEnquiry": enquiries = enquiries.filter((item) => item._id !== args.id); return null;
      case "events:checkIn": registrations = registrations.map((row) => (row._id === args.id ? { ...row, checkedInAt: args.undo ? undefined : t } : row)); return null;
      case "events:updateRegistration": registrations = registrations.map((row) => (row._id === args.id ? { ...row, status: args.status } : row)); return null;
      case "events:deleteRegistration": registrations = registrations.filter((row) => row._id !== args.id); return null;
      case "events:addRegistration": registrations = [...registrations, { _id: `r${t}`, eventId: args.eventId, name: args.name, email: args.email, phone: args.phone, organisation: args.organisation, status: "Confirmed", code: `GC${String(t).slice(-4)}`, createdAt: t, updatedAt: t }]; return null;
      case "cms:updateSubscriberStatus": subscribers = subscribers.map((row) => (row._id === args.id ? { ...row, status: args.status } : row)); return null;
      case "cms:deleteSubscriber": subscribers = subscribers.filter((row) => row._id !== args.id); return null;
      case "newsletter:saveCampaign": {
        if (args.id) { campaigns = campaigns.map((row) => (row._id === args.id ? { ...row, subject: args.subject, preheader: args.preheader, body: args.body, updatedAt: t, updatedBy: me } : row)); return args.id; }
        const id = `c${t}`;
        campaigns = [...campaigns, { _id: id, subject: args.subject, body: args.body, status: "Draft", createdAt: t, updatedAt: t, updatedBy: me }];
        return id;
      }
      case "newsletter:duplicateCampaign": { const row = campaigns.find((item) => item._id === args.id)!; const id = `c${t}`; campaigns = [...campaigns, { ...row, _id: id, subject: `${row.subject} (copy)`, status: "Draft", sentAt: undefined, sentCount: undefined, recipients: undefined, updatedAt: t }]; return id; }
      case "newsletter:deleteCampaign": campaigns = campaigns.filter((row) => row._id !== args.id); return null;
      case "newsletter:sendTest": case "newsletter:sendCampaign": throw new Error("Sending email is switched off in this preview.");
      case "site:saveRedirect": {
        const from = String(args.from).toLowerCase();
        if (!from.startsWith("/")) throw new Error("The old address must start with /.");
        if (args.id) redirects = redirects.map((row) => (row._id === args.id ? { ...row, from, to: args.to, permanent: args.permanent, note: args.note } : row));
        else redirects = [...redirects, { _id: `rd${t}`, from, to: args.to, permanent: args.permanent, note: args.note, hits: 0, createdAt: t, updatedBy: me }];
        return null;
      }
      case "site:deleteRedirect": redirects = redirects.filter((row) => row._id !== args.id); return null;
      case "site:restoreFromBin": {
        const item = bin.find((row) => row.id === args.id);
        bin = bin.filter((row) => row.id !== args.id);
        if (item?.row) entries.push({ ...(item.row as Row), status: "Draft" });
        return null;
      }
      case "site:purgeFromBin": bin = bin.filter((row) => row.id !== args.id); return null;
      case "site:saveCmsSettings": settings = { ...settings, ...(args.settings as Row) }; return null;
      case "cms:saveSiteSettings": site = { ...site, ...(args.settings as Row) }; return null;
      case "forms:saveForm": { const { key, ...form } = args; forms[String(key)] = { key, customised: true, updatedAt: t, updatedBy: me, form: { ...(forms[String(key)].form as Row), ...form } }; return null; }
      case "forms:resetForm": forms[String(args.key)] = { key: args.key, customised: false, updatedAt: null, updatedBy: null, form: DEFAULT_FORMS[args.key as keyof typeof DEFAULT_FORMS] }; return null;
      case "cms:saveMember": {
        const existing = members.find((row) => row.email === String(args.email).toLowerCase());
        if (existing) members = members.map((row) => (row === existing ? { ...row, name: args.name || row.name, role: args.role, status: args.status, sections: args.sections } : row));
        else members = [...members, { _id: `m${t}`, email: String(args.email).toLowerCase(), name: args.name || args.email, role: args.role, status: args.status, sections: args.sections, addedBy: me, createdAt: t }];
        return null;
      }
      case "cms:deleteMember": members = members.filter((row) => row._id !== args.id); return null;
      case "cms:updateMediaAsset": { const asset = media.find((row) => row._id === args.id); if (asset) Object.assign(asset, { name: args.name ?? asset.name, altText: args.altText, folder: args.folder, focalX: args.focalX, focalY: args.focalY }); return null; }
      case "cms:generateMediaUploadUrl": throw new Error("Uploads are switched off in this preview. Everything else works.");
      case "site:erasePersonalData": return { enquiries: 0, registrations: 0, subscribers: 0 };
      case "site:logBackup": return null;
      case "cms:saveRecord": records = records.map((row) => (row.id === (args.record as Row)?.id ? { ...row, ...(args.record as Row) } : row)); return null;
      default: return null;
    }
  };

  const queryOnce = (name: string, args: Row) => {
    if (name === "site:findPersonalData") {
      const email = String(args.email).toLowerCase();
      const found = { enquiries: enquiries.filter((row) => row.email === email), registrations: registrations.filter((row) => row.email === email), subscribers: subscribers.filter((row) => row.email === email) };
      return { email, export: found, counts: { enquiries: found.enquiries.length, registrations: found.registrations.length, subscribers: found.subscribers.length, cmsAccount: 0 } };
    }
    if (name === "site:exportBackup") return { exportedAt: Date.now(), note: "Sample backup from the CMS preview", entries, settings, site };
    return read(name, args);
  };

  const client = {
    watchQuery: (query: unknown, args: Row = {}) => {
      const name = getFunctionName(query as never);
      return {
        onUpdate: (callback: () => void) => { listeners.add(callback); return () => { listeners.delete(callback); }; },
        localQueryResult: () => read(name, args ?? {}),
        journal: () => undefined,
      };
    },
    mutation: async (ref: unknown, args: Row = {}) => {
      await new Promise((resolve) => setTimeout(resolve, 250));
      const result = write(getFunctionName(ref as never), args ?? {});
      notify();
      return result;
    },
    query: async (ref: unknown, args: Row = {}) => queryOnce(getFunctionName(ref as never), args ?? {}),
    action: async () => null,
    setAuth: () => undefined,
    clearAuth: () => undefined,
    close: async () => undefined,
  };
  return client;
}
