/**
 * Content collections: the single source of truth for every repeatable kind of
 * content on the site (team members, experiences, events, articles and so on).
 *
 * This file is shared by the Convex backend (validation, seeding) and the
 * Next.js app (CMS editor, public pages), so it must only import other dependency-free files (such as roles.ts).
 */
import { ROLES, SITE_ORIGIN, roleDescription } from "./roles";
import { SECTION_SEEDS } from "./sectionSeeds";
import { EXPERIENCE_CREDITS } from "./positioning";
import { EXPERIENCE_DETAILS, FAQ_SEEDS, INSIGHT_SEEDS, LATE_FAQ_SEEDS, PACKAGE_SEEDS, PLATFORM_DETAILS, SERVICE_DETAILS } from "./siteContent";

export type FieldType =
  | "text"
  | "textarea"
  | "richtext"
  | "number"
  | "date"
  | "datetime"
  | "select"
  | "tags"
  | "list"
  | "image"
  | "gallery"
  | "file"
  | "url"
  | "email"
  | "boolean"
  | "reference"
  | "references"
  | "repeater";

export type FieldDef = {
  key: string;
  label: string;
  type: FieldType;
  /** Required before an entry can be published (drafts may be incomplete). */
  required?: boolean;
  help?: string;
  placeholder?: string;
  options?: readonly string[];
  /** For reference fields: the collection key they point at. */
  collection?: CollectionKey;
  /** Maximum characters (text) or items (lists). */
  max?: number;
  /** For repeater fields: the shape of one row. */
  fields?: FieldDef[];
  group?: "Content" | "Case study" | "Details" | "Media" | "Registration" | "Applications" | "SEO";
  /** Shown as half width in the editor. */
  half?: boolean;
};

export type CollectionGroup = "Website" | "Events" | "Company" | "Resources";

export type CollectionDef = {
  key: CollectionKey;
  label: string;
  singular: string;
  description: string;
  group: CollectionGroup;
  icon: string;
  /** Public URL prefix for detail pages, if items have their own page. */
  routeBase?: string;
  /** Hint in the editor's title box, when "<singular> title" would be unclear. */
  titlePlaceholder?: string;
  /** What the big top box is called, e.g. "Full name". Defaults to "title". */
  titleLabel?: string;
  /** Public page that lists the items. */
  listPath?: string;
  /** Field shown under the title in CMS lists. */
  subtitleField?: string;
  /** Whether the CMS shows drag/reorder controls (otherwise sorted by a date field). */
  sortBy: "order" | { field: string; direction: "asc" | "desc" };
  fields: FieldDef[];
  seeds: SeedEntry[];
};

/** `addedLater` marks a seed written after sites may already have imported the collection; it is added to those once. */
export type SeedEntry = { slug: string; title: string; data: Record<string, unknown>; addedLater?: boolean };

export const COLLECTION_KEYS = [
  "team",
  "experiences",
  "services",
  "platforms",
  "insights",
  "events",
  "speakers",
  "galleries",
  "testimonials",
  "packages",
  "downloads",
  "press",
  "opportunities",
  "appearances",
  "faqs",
  "sections",
] as const;

export type CollectionKey = (typeof COLLECTION_KEYS)[number];

export const ENTRY_STATUSES = ["Draft", "Review", "Scheduled", "Published", "Archived"] as const;
export type EntryStatus = (typeof ENTRY_STATUSES)[number];

const seo: FieldDef[] = [
  { key: "seoTitle", label: "Search title", type: "text", max: 70, group: "SEO", help: "Shown in Google results and browser tabs. Leave blank to use the title." },
  { key: "seoDescription", label: "Search description", type: "textarea", max: 170, group: "SEO", help: "One or two sentences for search results and link previews." },
  { key: "socialImage", label: "Link preview image", type: "image", group: "SEO", help: "Used when the page is shared on WhatsApp, LinkedIn and other apps. 1200 × 630 works best." },
];

/** Social networks a team member can link, in the order shown in the editor. */
export const SOCIAL_PLATFORMS = ["LinkedIn", "Instagram", "X (Twitter)", "Facebook", "TikTok", "YouTube", "WhatsApp", "Threads", "Telegram", "GitHub", "Medium", "Substack", "Website", "Other"] as const;

/** The groups on Our Team, in the order they appear. "Advisors" is shown as the Advisory board. */
export const TEAM_GROUPS = [
  { key: "Leadership", label: "Leadership", tab: "Leadership" },
  { key: "Core team", label: "Core team", tab: "Core team" },
  { key: "Advisors", label: "Advisory board", tab: "Advisory board" },
  { key: "Consultants", label: "Consultancy", tab: "Consultancy" },
  { key: "Volunteers", label: "Volunteers", tab: "Volunteers" },
] as const;

export const EXPERIENCE_CATEGORIES = [
  "Conferences & Summits",
  "Policy & Institutional Convenings",
  "Youth & Community Events",
  "Cultural & Creative Experiences",
] as const;

export const EVENT_TYPES = ["In-house", "Partner", "Client", "Community", "Other"] as const;

export const INSIGHT_CATEGORIES = [
  "The Art of Gathering",
  "Event Strategy & Design",
  "Conferences & Convenings",
  "People & Experiences",
  "Partnerships & Communities",
  "Behind the Gathering",
  "Ideas & Perspectives",
  "Company News",
] as const;

/** Animated icons a section card can show (see src/app/animated-icons.tsx). */
export const ICON_NAMES = ["calendar", "chat", "mic", "users", "globe", "heart", "building", "spark", "compass", "megaphone", "mail", "target", "bulb", "handshake", "ticket", "clipboard"] as const;

export const APPEARANCE_ROLES = ["Moderator", "Speaker", "Keynote speaker", "Panellist", "MC / Host", "Facilitator"] as const;

export const FAQ_TOPICS = ["General", "Events", "Registrations", "Partnerships", "Working with us"] as const;

export const COLLECTIONS: Record<CollectionKey, CollectionDef> = {
  team: {
    key: "team",
    label: "Team",
    singular: "Team member",
    description: "Leadership and core team profiles shown on Our Team.",
    group: "Company",
    icon: "♙",
    listPath: "/our-team",
    subtitleField: "role",
    titleLabel: "name",
    titlePlaceholder: "Full name, e.g. Jack Sedah Jr.",
    sortBy: "order",
    fields: [
      { key: "role", label: "Role or title", type: "text", required: true },
      { key: "group", label: "Show under", type: "select", options: TEAM_GROUPS.map((g) => g.key), required: true, half: true, help: "Where this person appears on Our Team. Advisors show as the Advisory board and Consultants as Consultancy." },
      { key: "photo", label: "Portrait", type: "image", group: "Media", help: "A square or portrait photo. Leave empty to show initials." },
      { key: "shortBio", label: "Short bio", type: "textarea", required: true, help: "Shown on cards." },
      { key: "bio", label: "Full biography", type: "textarea", help: "Shown on Our Team. Leave a blank line between paragraphs." },
      { key: "note", label: "Small note under the bio", type: "text", help: "Optional." },
      { key: "linkedin", label: "LinkedIn URL", type: "url", half: true },
      { key: "email", label: "Public email", type: "email", half: true },
      {
        key: "socials",
        label: "Other social media",
        type: "repeater",
        group: "Details",
        help: "Add as many as you like. Pick the network, then paste the full link (starting with https://). Its icon appears on the person's card.",
        fields: [
          { key: "platform", label: "Network", type: "select", options: SOCIAL_PLATFORMS, half: true },
          { key: "url", label: "Link", type: "url", half: true, placeholder: "https://www.instagram.com/name" },
        ],
      },
    ],
    seeds: [
      {
        slug: "jack-sedah-jr",
        title: "Jack Sedah Jr.",
        data: {
          role: "Founder & Chief Executive Officer",
          group: "Leadership",
          shortBio:
            "Jack founded The Gathering & Co. and leads its vision, strategy and growth. He oversees client relationships, partnerships and the company's original platforms, and stays close to every project from concept to delivery.",
          bio:
            "Jack Sedah Jr. founded The Gathering & Co. to create gatherings that start with a clear purpose and leave something behind. As Founder and Chief Executive Officer, he sets the company's direction, leads relationships with clients, institutions and partners, and oversees the development of its original platforms, including The Gathering Summit.\n\nHe brings experience across international convenings, campus events and event communications. He chaired the Generation Mental Health Conference, which brought together more than 300 participants from over 25 countries; organised TEDxRiaraUniversity in collaboration with Riara University; and led social media and live coverage for the Africa Childcare Forum 2026 in Mombasa. Across these gatherings he has recruited and led more than 70 volunteers.\n\nJack is based in Nairobi.",
        },
      },
      {
        slug: "marvin-dennis-omondi-oyoo",
        title: "Marvin Dennis Omondi Oyoo",
        data: {
          role: "Director of Operations & Event Production",
          group: "Leadership",
          shortBio:
            "Marvin turns plans into gatherings that run smoothly. He leads operations and event production, from suppliers, venues and logistics to run sheets, crews and the event day itself.",
          bio:
            "Marvin Dennis Omondi Oyoo leads operations and event production at The Gathering & Co. He is responsible for how every gathering comes together on the ground: production plans and schedules, venue and supplier coordination, logistics, technical production, and the crews and volunteers who deliver on the day.\n\nHe works closely with clients and the creative team to make sure plans are realistic, budgets are respected and every detail is in place before guests arrive. On event days he runs operations from load-in to close, and afterwards he leads the reviews that help each gathering improve on the last.",
        },
      },
      {
        slug: "loraine-sagini",
        title: "Loraine (LoLo) Sagini",
        data: {
          role: "Head of Partnerships & Sponsorships",
          group: "Leadership",
          shortBio:
            "Loraine leads partnerships and sponsorships, building relationships with the brands, institutions and organisations that help our gatherings happen.",
          bio:
            "Loraine (LoLo) Sagini leads partnerships and sponsorships at The Gathering & Co. She identifies and develops relationships with corporate sponsors, institutions, development partners, media and community organisations, and shapes each partnership around what the partner wants to achieve and what the gathering needs.\n\nShe looks after partners from the first conversation to the final report: preparing proposals, agreeing commitments in writing, coordinating recognition and activations at events, and making sure every partner receives what was promised. She is the first point of contact for organisations interested in sponsoring or partnering on our gatherings and platforms.",
          email: "partnerships@thegatheringandco.online",
        },
      },
    ],
  },

  experiences: {
    key: "experiences",
    label: "Experiences",
    singular: "Experience",
    description: "Case studies on Experiences & Work, each with its own page.",
    group: "Website",
    icon: "◌",
    routeBase: "/experiences",
    listPath: "/experiences",
    subtitleField: "category",
    sortBy: "order",
    fields: [
      { key: "category", label: "Category", type: "select", options: EXPERIENCE_CATEGORIES, required: true, half: true },
      { key: "attribution", label: "Label", type: "text", required: true, half: true, help: "Short tag on the card, e.g. “The Gathering & Co.” or “In collaboration”." },
      { key: "description", label: "Short description", type: "textarea", required: true },
      { key: "role", label: "Role on the project", type: "text", required: true },
      { key: "place", label: "Location", type: "text", half: true, group: "Details" },
      { key: "date", label: "Dates", type: "text", half: true, group: "Details", placeholder: "13–15 October 2026" },
      { key: "story", label: "The story", type: "richtext", group: "Details", help: "About the event and our part in it." },
      { key: "brief", label: "The brief", type: "textarea", group: "Case study", help: "What the client or partner needed, and why the gathering mattered." },
      { key: "responsibilities", label: "What we did", type: "list", group: "Case study", help: "One item per line." },
      { key: "results", label: "The results", type: "richtext", group: "Case study", help: "What changed because of the gathering. Keep to what you can stand behind." },
      { key: "verifiedOutcomes", label: "Verified figures", type: "list", group: "Case study", help: "Only figures you can verify, e.g. “300+ participants”." },
      { key: "featuredOnHome", label: "Feature on the homepage", type: "boolean", help: "Show this experience on the homepage." },
      { key: "quote", label: "Partner quote", type: "textarea", group: "Case study", help: "In the partner's own words, with their permission." },
      { key: "quoteBy", label: "Quote by", type: "text", half: true, group: "Case study" },
      { key: "quoteRole", label: "Their role and organisation", type: "text", half: true, group: "Case study" },
      { key: "coverImage", label: "Cover image", type: "image", group: "Media" },
      { key: "photos", label: "Event photos", type: "gallery", group: "Media", help: "Upload photos from this event. They appear on the event's page." },
      { key: "photoConsent", label: "People in these photos agreed to publication", type: "boolean", group: "Media", help: "Photos appear on the website only once this is ticked. Remove any photo when someone asks." },
      { key: "gallery", label: "Linked gallery (optional)", type: "reference", collection: "galleries", group: "Media" },
      { key: "testimonials", label: "Testimonials", type: "references", collection: "testimonials", group: "Details" },
      ...seo,
    ],
    seeds: [
      {
        slug: "generation-mental-health-conference",
        title: "Generation Mental Health Conference",
        data: {
          category: "Youth & Community Events",
          ...EXPERIENCE_CREDITS["generation-mental-health-conference"],
          description: "An international youth conference on mental health, themed “Bridging Voices, Building Futures: Youth Innovation in Mental Health”.",
          responsibilities: ["Conference leadership and chairing", "Programme design and coordination", "Speaker and stakeholder engagement", "International participant engagement", "Volunteer recruitment and management"],
          verifiedOutcomes: ["300+ participants", "25+ countries", "20+ volunteers", "10+ international organisations"],
        },
      },
      {
        slug: "africa-childcare-forum-2026",
        title: "Africa Childcare Forum 2026",
        data: {
          category: "Policy & Institutional Convenings",
          place: "Mombasa, Kenya",
          date: "13–15 October 2026",
          ...EXPERIENCE_CREDITS["africa-childcare-forum-2026"],
          description: "An international forum on childcare in Africa. We planned and ran the event's social media and live coverage.",
          responsibilities: ["Social media strategy and planning", "Campaign planning", "Content creation and coordination", "Live event coverage", "Digital audience engagement"],
        },
      },
      {
        slug: "tedx-riara-university",
        title: "TEDxRiaraUniversity",
        data: {
          category: "Conferences & Summits",
          ...EXPERIENCE_CREDITS["tedx-riara-university"],
          description: "An ideas event at Riara University that brought speakers, students and guests together for a programme of talks.",
          responsibilities: ["Event concept development", "Speaker coordination", "Programme planning", "Event organisation", "Event digital systems"],
          verifiedOutcomes: ["105 attendees", "In collaboration with Riara University"],
        },
      },
      {
        slug: "gor-mahia-book-launch",
        title: "Gor Mahia Book Launch",
        data: {
          category: "Cultural & Creative Experiences",
          role: "Event management by The Gathering & Co.",
          attribution: "The Gathering & Co.",
          description: "A cultural book launch that brought together more than 200 guests.",
          responsibilities: ["Event management", "Guest experience", "Run of show", "Venue coordination"],
          verifiedOutcomes: ["200+ attendees"],
        },
      },
    ],
  },

  services: {
    key: "services",
    label: "Services",
    singular: "Service",
    description: "The capabilities listed on What We Do, each with its own page.",
    group: "Website",
    icon: "✳",
    routeBase: "/what-we-do",
    listPath: "/what-we-do",
    subtitleField: "promise",
    sortBy: "order",
    fields: [
      { key: "promise", label: "One-line promise", type: "text", required: true, help: "Shown in the services list, e.g. “Find the reason before choosing the room.”" },
      { key: "lead", label: "Introduction", type: "textarea", required: true, help: "Opens the service's own page." },
      { key: "work", label: "Typical work (short)", type: "text", help: "A short line of examples, separated by ·" },
      { key: "scope", label: "Capabilities", type: "list", required: true, group: "Details", help: "One capability per line." },
      { key: "overview", label: "Full description", type: "richtext", group: "Details", help: "Main text on the service page. Blank line between paragraphs." },
      { key: "audiences", label: "Who it is for", type: "list", group: "Details", help: "One line each." },
      { key: "deliverables", label: "What you receive", type: "list", group: "Details", help: "One line each." },
      { key: "formats", label: "Relevant formats", type: "textarea", group: "Details" },
      { key: "image", label: "Image", type: "image", group: "Media" },
      { key: "testimonials", label: "Testimonials", type: "references", collection: "testimonials", group: "Details" },
      ...seo,
    ],
    seeds: [
      {
        slug: "event-strategy",
        title: "Event Strategy & Concept Development",
        data: {
          promise: "Find the reason before choosing the room.",
          lead: "We help turn an idea, objective or institutional priority into a considered event concept.",
          work: "Concept development · positioning · audience · format · programme architecture · creative direction",
          scope: ["Event concept development", "Event positioning and objectives", "Audience identification", "Format selection", "Event naming and thematic development", "Programme architecture", "Audience journey planning", "Creative direction", "Event experience design", "Strategic planning and advisory"],
          formats: "Early-stage event concepts · New event platforms · Institutional priorities · Organisation-wide convenings",
        },
      },
      {
        slug: "conferences-and-convenings",
        title: "Conferences & Convenings",
        data: {
          promise: "Create space for ideas, institutions and people to meet.",
          lead: "We develop and coordinate gatherings that bring people, institutions and perspectives together around important subjects and opportunities for collaboration.",
          work: "Conferences · summits · policy dialogues · roundtables · consultations · workshops",
          scope: ["International, corporate and academic conferences", "Youth summits and leadership forums", "Policy dialogues and stakeholder consultations", "Innovation forums and institutional convenings", "Public lectures and roundtables", "Workshops and masterclasses", "Programme coordination", "Speaker and participant coordination"],
          formats: "Conferences · Summits · Forums · Dialogues · Consultations · Roundtables · Workshops",
        },
      },
      {
        slug: "event-management-and-production",
        title: "Event Management & Production",
        data: {
          promise: "Coordinate the many details behind a thoughtful experience.",
          lead: "We coordinate the people, planning and operational requirements needed to deliver a considered gathering.",
          work: "Planning · venue and suppliers · speakers · production coordination · event-day operations",
          scope: ["Project planning and event coordination", "Production schedules", "Venue and supplier coordination", "Technical production coordination with specialists", "Guest and speaker coordination", "Stage and programme coordination", "Event-day management", "Logistics and operational oversight"],
          formats: "Conferences · Launches · Forums · Summits · Workshops · Brand experiences",
        },
      },
      {
        slug: "brand-experiences",
        title: "Brand Experiences & Activations",
        data: {
          promise: "Make a meaningful connection between organisations and people.",
          lead: "We create experiences that enable organisations to connect with people in purposeful and memorable ways.",
          work: "Launches · activations · corporate experiences · creative showcases · public engagement",
          scope: ["Product launches", "Brand activations", "Experiential marketing events", "Corporate experiences", "Public engagement events", "Creative showcases", "Networking experiences", "Brand-led gatherings"],
          formats: "Launches · Activations · Showcases · Corporate events · Public experiences",
        },
      },
      {
        slug: "partnerships-and-community",
        title: "Partnerships & Community Engagement",
        data: {
          promise: "Bring the right partners and communities into the conversation.",
          lead: "We support relationships and collaborative opportunities that strengthen events and the communities around them.",
          work: "Sponsorship · institutional engagement · community relationships · collaboration",
          scope: ["Partnership strategy", "Sponsorship development", "Institutional and community engagement", "Stakeholder coordination", "Partner relationship management", "Collaborative event development", "Partnership fulfilment coordination"],
          formats: "Strategic partnerships · Sponsorship · Institutional collaboration · Community engagement",
        },
      },
      {
        slug: "event-communications",
        title: "Event Communications & Content",
        data: {
          promise: "Carry the story before, during and after the gathering.",
          lead: "We support the communications and documentation of events before, during and after they happen.",
          work: "Communications planning · campaigns · content coordination · documentation · reporting",
          scope: ["Event communications planning", "Event branding coordination", "Social media and campaign coordination", "Event copywriting", "Digital content coordination", "Live event communications", "Event documentation", "Post-event communications and reporting"],
          formats: "Conference communications · Campaigns · Live coverage · Event documentation · Post-event reports",
        },
      },
      {
        slug: "moderation-and-speaking",
        title: "Moderation, Speaking & Panels",
        addedLater: true,
        data: {
          promise: "Bring a steady voice to your stage.",
          lead: "Book a member of our leadership team to moderate a panel, host your programme, speak or join a panel at your event.",
          work: "Panel moderation · MC and programme hosting · keynotes and talks · panel participation · facilitation",
          scope: ["Panel and fireside-chat moderation", "MC and programme hosting", "Keynotes and talks", "Panel participation", "Workshop and roundtable facilitation", "Speaker briefing and preparation", "Audience Q&A management"],
          formats: "Conferences · Summits · Policy dialogues · Launches · Campus and youth events · Webinars",
        },
      },
    ],
  },

  platforms: {
    key: "platforms",
    label: "Platforms",
    singular: "Platform",
    description: "Original event concepts on Our Platforms, each with its own page.",
    group: "Website",
    icon: "⌑",
    routeBase: "/platforms",
    listPath: "/platforms",
    subtitleField: "state",
    sortBy: "order",
    fields: [
      { key: "state", label: "Status line", type: "text", required: true, help: "Short, e.g. “In development” or “Coming 2027”." },
      { key: "theme", label: "Theme", type: "text", required: true, half: true },
      { key: "nextEdition", label: "Next edition", type: "text", half: true, help: "Leave blank until a date is confirmed." },
      { key: "description", label: "Short description", type: "textarea", required: true },
      { key: "lead", label: "Page introduction", type: "textarea", required: true },
      { key: "overview", label: "Full description", type: "richtext", group: "Details", help: "Main text on the platform page. Use ## for headings and - for bullets." },
      { key: "themes", label: "Programme themes", type: "list", group: "Details" },
      { key: "note", label: "Status note", type: "textarea", group: "Details", help: "Optional line about status, licensing or dates." },
      { key: "image", label: "Image", type: "image", group: "Media" },
      ...seo,
    ],
    seeds: [
      {
        slug: "fuckup-nights-nairobi",
        title: "FuckUp Nights Nairobi",
        data: {
          state: "In development",
          theme: "Failure, resilience & learning",
          description: "A night for entrepreneurs, professionals and creatives to share what did not go to plan, and what they learned from it.",
          lead: "Honest stories about failure, setbacks and resilience, told by the people who lived them.",
          themes: ["Live storytelling", "Founder conversations", "Panel discussions", "Audience interaction", "Community networking"],
          note: "We are working towards a licensed FuckUp Nights chapter in Nairobi. Dates will be announced once the licence is in place.",
        },
      },
      {
        slug: "tedx-countdown",
        title: "TEDx Countdown",
        data: {
          state: "Proposed",
          theme: "Climate, ideas & action",
          description: "A climate-focused event on innovation, policy, sustainability and the future.",
          lead: "Ideas and action on climate, from innovation and policy to the solutions young people are already building.",
          themes: ["Climate innovation", "Climate policy", "Energy transitions", "Cities and sustainability", "Food systems", "Youth-led climate solutions"],
          note: "TEDx Countdown events run under licence from TED. We will share dates once our licence is confirmed.",
        },
      },
      {
        slug: "the-gathering-summit",
        title: "The Gathering Summit",
        data: {
          state: "In development",
          theme: "Ideas · People · Systems · Futures",
          description: "Our flagship convening for people shaping institutions, enterprise, leadership and the future.",
          lead: "Ideas. People. Systems. Futures. A flagship convening across leadership, institutions, enterprise and society.",
          themes: ["Power Room · Leadership, governance and institutions", "Intelligence Room · Technology, research and emerging ideas", "Enterprise Room · Business, investment and opportunity", "Human Futures Room · Society, culture and communities"],
          note: "The first edition is in planning. Partners and speakers interested in shaping it can contact us now.",
        },
      },
    ],
  },

  insights: {
    key: "insights",
    label: "Insights",
    singular: "Article",
    description: "Journal articles on Insights, each with its own page.",
    group: "Website",
    icon: "≡",
    routeBase: "/insights",
    listPath: "/insights",
    subtitleField: "category",
    sortBy: { field: "publishedOn", direction: "desc" },
    fields: [
      { key: "category", label: "Category", type: "select", options: INSIGHT_CATEGORIES, required: true, half: true },
      { key: "publishedOn", label: "Article date", type: "date", required: true, half: true },
      { key: "author", label: "Author", type: "reference", collection: "team", half: true },
      { key: "tags", label: "Tags", type: "tags", half: true },
      { key: "featuredOnHome", label: "Feature on the homepage", type: "boolean", help: "Show this article among the homepage highlights." },
      { key: "excerpt", label: "Excerpt", type: "textarea", required: true, help: "Shown in the article list and link previews." },
      { key: "body", label: "Article", type: "richtext", required: true, help: "Use a blank line between paragraphs, ## for a heading, - for a bullet, **bold** and [link text](https://…)." },
      { key: "coverImage", label: "Cover image", type: "image", group: "Media" },
      ...seo,
    ],
    seeds: INSIGHT_SEEDS,
  },

  events: {
    key: "events",
    label: "Events",
    singular: "Event",
    description: "Upcoming and past gatherings on Events, with optional registration.",
    group: "Events",
    icon: "◷",
    routeBase: "/events",
    listPath: "/events",
    subtitleField: "startsAt",
    sortBy: { field: "startsAt", direction: "desc" },
    fields: [
      { key: "startsAt", label: "Starts", type: "datetime", required: true, half: true },
      { key: "endsAt", label: "Ends", type: "datetime", half: true },
      { key: "venue", label: "Venue", type: "text", half: true },
      { key: "city", label: "City", type: "text", half: true },
      { key: "format", label: "Format", type: "select", options: ["In person", "Online", "Hybrid"], required: true, half: true },
      { key: "eventStatus", label: "Event status", type: "select", options: ["Scheduled", "Postponed", "Cancelled"], half: true, help: "Past events are labelled automatically after their end date." },
      { key: "eventType", label: "Event type", type: "select", options: EVENT_TYPES, required: true, half: true, help: "Choose In-house for our own events. Choose Partner, Client, Community or Other for events we host with or for others." },
      { key: "host", label: "Host or partner", type: "text", half: true, help: "Name of the partner, client or host shown on listings as “With …”. Leave blank for our own events." },
      { key: "sponsors", label: "Hosts & sponsors", type: "text", half: true, help: "Names shown in a strip on the event page, separated by commas." },
      { key: "venueMapLink", label: "Map link", type: "url", group: "Details", help: "A Google Maps or Apple Maps link for the venue." },
      { key: "venueDirections", label: "Directions", type: "textarea", group: "Details" },
      { key: "venueParking", label: "Parking", type: "text", group: "Details" },
      { key: "venueAccessibility", label: "Accessibility note", type: "textarea", group: "Details" },
      { key: "dressCode", label: "Dress code", type: "text", half: true, group: "Details" },
      { key: "dayContact", label: "Contact on the day", type: "text", half: true, group: "Details" },
      { key: "gatherosCode", label: "GatherOS event code", type: "text", half: true, group: "Details", help: "Filled in when you link the event with GatherOS. You can also paste a code here." },
      { key: "featuredOnHome", label: "Feature on the homepage", type: "boolean", help: "Show this event in the homepage upcoming list." },
      { key: "summary", label: "Summary", type: "textarea", required: true },
      { key: "description", label: "Full description", type: "richtext" },
      {
        key: "programme",
        label: "Programme",
        type: "repeater",
        group: "Details",
        fields: [
          { key: "time", label: "Time", type: "text", half: true },
          { key: "title", label: "Session", type: "text", half: true },
          { key: "details", label: "Details", type: "textarea" },
        ],
      },
      { key: "speakers", label: "Speakers", type: "references", collection: "speakers", group: "Details" },
      { key: "coverImage", label: "Cover image", type: "image", group: "Media" },
      { key: "photos", label: "Event photos", type: "gallery", group: "Media", help: "After the event, upload photos here. They appear on the event's page." },
      { key: "photoConsent", label: "People in these photos agreed to publication", type: "boolean", group: "Media", help: "Photos appear on the website only once this is ticked." },
      { key: "recapOutcome", label: "Recap: outcome line", type: "text", group: "Details", help: "One line on what the event achieved." },
      { key: "recapAttendance", label: "Recap: attendance", type: "text", half: true, group: "Details" },
      { key: "recapCountries", label: "Recap: countries", type: "text", half: true, group: "Details" },
      { key: "recapText", label: "Recap: summary", type: "richtext", group: "Details" },
      { key: "recapVideoUrl", label: "Recap: video link", type: "url", group: "Details" },
      { key: "recapGallery", label: "Recap: gallery", type: "reference", collection: "galleries", group: "Details" },
      { key: "relatedEvents", label: "Related events", type: "references", collection: "events", group: "Details" },
      { key: "gallery", label: "Linked gallery (optional)", type: "reference", collection: "galleries", group: "Media" },
      { key: "registration", label: "Registration", type: "select", options: ["None", "On this site", "External link"], required: true, group: "Registration" },
      { key: "registrationUrl", label: "External registration link", type: "url", group: "Registration", help: "Only used with “External link”." },
      { key: "capacity", label: "Capacity", type: "number", half: true, group: "Registration", help: "Leave blank for no limit." },
      { key: "waitlist", label: "Offer a waitlist when full", type: "boolean", half: true, group: "Registration" },
      { key: "registrationClosesAt", label: "Registration closes", type: "datetime", half: true, group: "Registration" },
      { key: "eventBadge", label: "Status badge", type: "select", options: ["Automatic", "Sold out", "Few seats left", "Registration closed"], half: true, group: "Registration", help: "Automatic uses real numbers when capacity and a count are known. Pick a badge to show it by hand." },
      { key: "reminderDaysBefore", label: "Send a reminder before the event", type: "select", options: ["Off", "1 day before", "2 days before", "3 days before", "7 days before"], half: true, group: "Registration", help: "Confirmed guests get the reminder message below. Each guest gets it once." },
      { key: "reminderMessage", label: "Reminder message", type: "textarea", group: "Registration", help: "Included in the reminder email. Leave blank to use the event details only." },
      { key: "reminderChannels", label: "Also send reminders by", type: "select", options: ["Email only", "Email + SMS", "Email + WhatsApp", "Email + SMS + WhatsApp"], group: "Registration", help: "SMS and WhatsApp go to confirmed guests who gave a phone number. Needs the message service set up on Convex (SENT_API_KEY and SENT_PROJECT_ID)." },
      { key: "confirmationMessage", label: "Confirmation message", type: "textarea", group: "Registration", help: "Shown after registering and included in the confirmation email." },
      {
        key: "tickets",
        label: "Ticket types",
        type: "repeater",
        group: "Registration",
        help: "Optional. Leave empty for a free event. With ticket types, people choose one when they register.",
        fields: [
          { key: "title", label: "Ticket name", type: "text", half: true, placeholder: "Early bird" },
          { key: "price", label: "Price", type: "text", half: true, placeholder: "KES 2,500 or Free" },
          { key: "details", label: "What's included", type: "textarea" },
        ],
      },
      { key: "paymentInstructions", label: "How to pay", type: "textarea", group: "Registration", help: "Shown after registering and in the confirmation email for paid tickets, e.g. M-Pesa Paybill and account number." },
      { key: "paymentLink", label: "Online payment link", type: "url", group: "Registration", help: "Optional. A payment page from your provider (for example Paystack, Flutterwave or M-Pesa), shown with the instructions." },
      { key: "onlinePayments", label: "Take ticket payments online", type: "boolean", group: "Registration", help: "Paid tickets can be paid by card and M-Pesa right after registering, through Paystack. Needs PAYSTACK_SECRET_KEY on Convex." },
      { key: "ticketCurrency", label: "Ticket currency", type: "select", options: ["KES", "USD", "GBP", "EUR", "TZS", "UGX", "ZAR", "NGN"], half: true, group: "Registration", help: "Used for online ticket payments. Prices without a currency use this one." },
      { key: "joiningLink", label: "Private joining link", type: "url", group: "Registration", help: "Shown only after registration. Never public." },
      { key: "joiningPasscode", label: "Private joining passcode", type: "text", group: "Registration", help: "Shown only after registration." },
      ...seo,
    ],
    seeds: [],
  },

  speakers: {
    key: "speakers",
    label: "Speakers",
    singular: "Speaker",
    description: "Speaker and contributor profiles, reused across events.",
    group: "Events",
    icon: "◎",
    subtitleField: "organisation",
    sortBy: "order",
    fields: [
      { key: "role", label: "Title", type: "text", half: true },
      { key: "organisation", label: "Organisation", type: "text", half: true },
      { key: "photo", label: "Photo", type: "image", group: "Media" },
      { key: "bio", label: "Bio", type: "textarea" },
      { key: "linkedin", label: "LinkedIn URL", type: "url" },
    ],
    seeds: [],
  },

  galleries: {
    key: "galleries",
    label: "Galleries",
    singular: "Gallery",
    description: "Photo albums from gatherings, linked to events and experiences.",
    group: "Events",
    icon: "▦",
    routeBase: "/gallery",
    listPath: "/gallery",
    subtitleField: "date",
    sortBy: { field: "date", direction: "desc" },
    fields: [
      { key: "date", label: "Date", type: "date", half: true },
      { key: "location", label: "Location", type: "text", half: true },
      { key: "description", label: "Description", type: "textarea" },
      { key: "photos", label: "Photos", type: "gallery", required: true, group: "Media" },
      { key: "photoConsent", label: "People in these photos agreed to publication", type: "boolean", required: true, group: "Details", help: "Required before publishing. Remove any photo when someone asks." },
      ...seo,
    ],
    seeds: [],
  },

  testimonials: {
    key: "testimonials",
    label: "Testimonials",
    singular: "Testimonial",
    description: "Quotes from clients, partners and guests, with permission recorded.",
    group: "Company",
    icon: "❝",
    subtitleField: "organisation",
    sortBy: "order",
    fields: [
      { key: "quote", label: "Quote", type: "textarea", required: true },
      { key: "person", label: "Name", type: "text", required: true, half: true },
      { key: "role", label: "Role", type: "text", half: true },
      { key: "organisation", label: "Organisation", type: "text", half: true },
      { key: "photo", label: "Photo", type: "image", group: "Media" },
      { key: "permission", label: "This person agreed to be quoted publicly", type: "boolean", required: true, help: "Required before publishing." },
      { key: "permissionNote", label: "How permission was given", type: "text", placeholder: "Email of 12 March 2026" },
      { key: "featured", label: "Feature on the homepage", type: "boolean" },
    ],
    seeds: [],
  },

  packages: {
    key: "packages",
    label: "Partnership packages",
    singular: "Package",
    description: "Sponsorship and partnership tiers shown on Partnerships.",
    group: "Company",
    icon: "❖",
    listPath: "/partnerships",
    subtitleField: "price",
    sortBy: "order",
    fields: [
      { key: "price", label: "Price", type: "text", required: true, half: true, placeholder: "On request", help: "A figure such as “KES 500,000”, or “On request”." },
      { key: "highlighted", label: "Highlight this package", type: "boolean", half: true },
      { key: "summary", label: "Summary", type: "textarea", required: true },
      { key: "benefits", label: "Benefits", type: "list", required: true, help: "One benefit per line." },
      { key: "ctaLabel", label: "Button label", type: "text", placeholder: "Discuss this package", half: true },
      { key: "prospectus", label: "Prospectus download", type: "reference", collection: "downloads", half: true },
    ],
    seeds: PACKAGE_SEEDS,
  },

  downloads: {
    key: "downloads",
    label: "Downloads",
    singular: "Download",
    description: "PDFs and documents on Resources: decks, reports and media kits.",
    group: "Resources",
    icon: "⇩",
    routeBase: "/resources",
    listPath: "/resources",
    subtitleField: "category",
    sortBy: "order",
    fields: [
      { key: "category", label: "Category", type: "select", options: ["Capability statement", "Sponsorship", "Media kit", "Careers", "Report", "Other"], required: true, half: true },
      { key: "file", label: "File", type: "file", required: true, half: true, help: "PDF, Word, PowerPoint, Excel or ZIP, up to 50 MB." },
      { key: "description", label: "Description", type: "textarea" },
      { key: "coverImage", label: "Cover image", type: "image", group: "Media" },
    ],
    seeds: [
      { slug: "capability-statement", title: "Capability statement", data: { category: "Capability statement", file: `${SITE_ORIGIN}/downloads/the-gathering-and-co-capability-statement.pdf`, description: "Who we are, our seven services, how we work, our track record and leadership team. Always up to date; save it as a PDF." } },
      { slug: "partnership-sponsorship-prospectus", title: "Partnership & sponsorship prospectus", data: { category: "Sponsorship", file: `${SITE_ORIGIN}/downloads/the-gathering-and-co-sponsorship-prospectus.pdf`, description: "Why partner with us, our platforms in development, ways to partner and how a partnership comes together. Always up to date; save it as a PDF." } },
      { slug: "logo-pack", title: "Logo pack", data: { category: "Media kit", file: `${SITE_ORIGIN}/downloads/the-gathering-and-co-logos.zip`, description: "Our logos in SVG and PNG, for light and dark backgrounds, with usage notes." } },
      { slug: "rules-of-engagement", title: "Rules of engagement", data: { category: "Careers", file: `${SITE_ORIGIN}${"/downloads/roles/rules-of-engagement.pdf"}`, description: "How we work with collaborators and volunteers. Always up to date; save it as a PDF." } },
    ],
  },

  press: {
    key: "press",
    label: "Press",
    singular: "Press item",
    description: "Press releases and media coverage on Press.",
    group: "Resources",
    icon: "✎",
    routeBase: "/press",
    listPath: "/press",
    subtitleField: "kind",
    sortBy: { field: "date", direction: "desc" },
    fields: [
      { key: "kind", label: "Type", type: "select", options: ["Press release", "Coverage"], required: true, half: true },
      { key: "date", label: "Date", type: "date", required: true, half: true },
      { key: "outlet", label: "Publication", type: "text", half: true, help: "For coverage only." },
      { key: "url", label: "Link to the article", type: "url", half: true, help: "For coverage only." },
      { key: "excerpt", label: "Excerpt", type: "textarea", required: true },
      { key: "body", label: "Press release text", type: "richtext", help: "For press releases only." },
      { key: "coverImage", label: "Image", type: "image", group: "Media" },
      ...seo,
    ],
    seeds: [],
  },

  opportunities: {
    key: "opportunities",
    label: "Opportunities",
    singular: "Opportunity",
    description: "Open roles, volunteer calls and collaborator calls on Work With Us.",
    group: "Company",
    icon: "↗",
    routeBase: "/opportunities",
    listPath: "/work-with-us",
    subtitleField: "kind",
    sortBy: "order",
    fields: [
      { key: "kind", label: "Type", type: "select", options: ["Role", "Internship", "Volunteer", "Collaborator"], required: true, half: true },
      { key: "deadline", label: "Apply by", type: "date", half: true },
      { key: "location", label: "Location", type: "text", half: true, placeholder: "Nairobi or remote" },
      { key: "commitment", label: "Commitment", type: "text", half: true, placeholder: "Project-based, 3 months" },
      { key: "summary", label: "Summary", type: "textarea", required: true },
      { key: "description", label: "Full description", type: "richtext", required: true },
      { key: "document", label: "Role description document", type: "file", group: "Details", help: "Optional. A PDF offered alongside the role description, which visitors can always save as a PDF from the role page." },
      { key: "applicationsClosed", label: "Stop taking applications", type: "boolean", group: "Applications", help: "Hides the Apply button and closes the form now, even before the Apply by date. Applications already received stay in Applications." },
      { key: "applicationQuestions", label: "Extra questions for this opportunity", type: "list", group: "Applications", help: "Optional. One question per line, e.g. “Which events have you photographed?”. Each appears on the application form with a box to answer. The standard questions are edited under Forms → Application." },
      ...seo,
    ],
    seeds: ROLES.map((role) => ({
      slug: role.slug,
      title: role.title,
      data: {
        kind: role.kind === "Volunteer" ? "Volunteer" : "Role",
        location: "Nairobi and event locations",
        commitment: role.kind === "Volunteer" ? "Per event" : "Project-based",
        summary: role.summary,
        description: roleDescription(role),
      },
    })),
  },

  appearances: {
    key: "appearances",
    label: "Speaking & moderation",
    singular: "Appearance",
    description: "Events where our team spoke, moderated, hosted or sat on a panel. Shown on Experiences & Work under “Our team on stage”.",
    titlePlaceholder: "Event name, e.g. Nairobi Youth Leadership Summit 2026",
    group: "Company",
    icon: "◉",
    listPath: "/experiences",
    subtitleField: "role",
    sortBy: { field: "date", direction: "desc" },
    fields: [
      { key: "person", label: "Team member", type: "reference", collection: "team", required: true, half: true },
      { key: "role", label: "Role", type: "select", options: APPEARANCE_ROLES, required: true, half: true },
      { key: "organiser", label: "Organised by", type: "text", half: true },
      { key: "date", label: "Date", type: "date", required: true, half: true },
      { key: "place", label: "Location", type: "text", half: true, placeholder: "Nairobi, Kenya" },
      { key: "topic", label: "Session or topic", type: "text" },
      { key: "summary", label: "Short description", type: "textarea", help: "One or two sentences about the session." },
      { key: "link", label: "Link", type: "url", help: "Event page, recording or article. Optional." },
      { key: "photo", label: "Photo", type: "image", group: "Media", help: "A photo from the session. Optional." },
    ],
    seeds: [],
  },

  sections: {
    key: "sections",
    label: "Page sections",
    singular: "Section",
    description: "The wording of built-in sections across the website: headings, paragraphs, cards and figures. Each section has a fixed place, shown under “Where it appears”. Keep the web address as it is.",
    group: "Website",
    icon: "▥",
    subtitleField: "location",
    sortBy: "order",
    fields: [
      { key: "location", label: "Where it appears", type: "text", help: "For reference only." },
      { key: "hidden", label: "Hide this section on the website", type: "boolean" },
      { key: "eyebrow", label: "Small label above the heading", type: "text", half: true },
      { key: "heading", label: "Heading", type: "text", half: true },
      { key: "headingSize", label: "Heading size", type: "select", options: ["Default", "Larger", "Large", "Extra large"], half: true, help: "Makes this section's heading bigger. The whole site's sizes are under Design." },
      { key: "headingAccent", label: "Heading, second line (in green)", type: "text", help: "Optional. Shown on a new line in the brand green." },
      { key: "intro", label: "Introduction", type: "textarea" },
      { key: "body", label: "Main text", type: "richtext", help: "Leave a blank line between paragraphs. Use ## for a heading, - for a bullet, **bold** and [link text](https://…)." },
      {
        key: "items",
        label: "Cards or list items",
        type: "repeater",
        help: "Cards, figures or list points, in order.",
        fields: [
          { key: "label", label: "Number or figure", type: "text", half: true, help: "e.g. 600+ or 01–02. Optional." },
          { key: "icon", label: "Animated icon", type: "select", options: ICON_NAMES, half: true },
          { key: "title", label: "Title", type: "text" },
          { key: "text", label: "Text", type: "textarea" },
        ],
      },
      { key: "buttonLabel", label: "Button text", type: "text", half: true },
      { key: "buttonUrl", label: "Button link", type: "url", half: true },
    ],
    seeds: SECTION_SEEDS,
  },

  faqs: {
    key: "faqs",
    label: "FAQs",
    singular: "Question",
    description: "Frequently asked questions on the FAQs page, grouped by topic.",
    group: "Resources",
    icon: "?",
    listPath: "/faqs",
    subtitleField: "topic",
    sortBy: "order",
    fields: [
      { key: "topic", label: "Topic", type: "select", options: FAQ_TOPICS, required: true },
      { key: "answer", label: "Answer", type: "textarea", required: true },
      { key: "showOnHomepage", label: "Show on the homepage", type: "boolean", help: "Up to six questions. If none are ticked, the first six are shown." },
    ],
    seeds: [...FAQ_SEEDS, ...LATE_FAQ_SEEDS],
  },
};

for (const seed of COLLECTIONS.services.seeds) Object.assign(seed.data, SERVICE_DETAILS[seed.slug] ?? {});
for (const seed of COLLECTIONS.platforms.seeds) Object.assign(seed.data, PLATFORM_DETAILS[seed.slug] ?? {});
for (const seed of COLLECTIONS.experiences.seeds) Object.assign(seed.data, EXPERIENCE_DETAILS[seed.slug] ?? {});

export const COLLECTION_LIST: CollectionDef[] = COLLECTION_KEYS.map((key) => COLLECTIONS[key]);

export function isCollectionKey(value: string): value is CollectionKey {
  return (COLLECTION_KEYS as readonly string[]).includes(value);
}

export function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Media references stored in content point at Convex storage. */
export const MEDIA_PREFIX = "convex-media:";

export function isMediaReference(value: unknown): value is string {
  return typeof value === "string" && value.startsWith(MEDIA_PREFIX);
}

export function safeLink(value: unknown): string {
  if (typeof value !== "string") return "";
  const href = value.trim();
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  if (/^(https:\/\/|mailto:|tel:)/i.test(href)) return href;
  return "";
}

/**
 * Checks an entry's data against its collection. Drafts only need valid types;
 * anything going live must also have every required field filled.
 */
export function validateEntryData(
  def: CollectionDef,
  data: Record<string, unknown>,
  { forPublish }: { forPublish: boolean },
): string[] {
  const problems: string[] = [];
  for (const field of def.fields) {
    const value = data[field.key];
    const empty =
      value === undefined ||
      value === null ||
      value === "" ||
      (Array.isArray(value) && value.length === 0) ||
      (field.type === "boolean" && value !== true && field.required);
    if (empty) {
      if (forPublish && field.required) problems.push(`${field.label} is required before publishing.`);
      continue;
    }
    switch (field.type) {
      case "text":
      case "textarea":
      case "richtext":
      case "select":
      case "date":
      case "email":
      case "url":
      case "image":
      case "file":
      case "reference":
        if (typeof value !== "string") problems.push(`${field.label} must be text.`);
        else if (field.max && value.length > field.max) problems.push(`${field.label} must be ${field.max} characters or fewer.`);
        else if (field.type === "select" && field.options && !field.options.includes(value)) problems.push(`${field.label} has an unknown option.`);
        else if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) problems.push(`${field.label} must be a valid email address.`);
        else if (field.type === "url" && !safeLink(value)) problems.push(`${field.label} must start with https:// or /.`);
        else if (field.type === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(value)) problems.push(`${field.label} must be a date.`);
        else if ((field.type === "image" || field.type === "file") && !isMediaReference(value) && !/^https:\/\//.test(value)) problems.push(`${field.label} must be an uploaded file.`);
        break;
      case "number":
      case "datetime":
        if (typeof value !== "number" || !Number.isFinite(value)) problems.push(`${field.label} must be a number.`);
        else if (field.type === "number" && value < 0) problems.push(`${field.label} can't be negative.`);
        break;
      case "boolean":
        if (typeof value !== "boolean") problems.push(`${field.label} must be yes or no.`);
        break;
      case "tags":
      case "list":
      case "references":
        if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) problems.push(`${field.label} must be a list.`);
        else if (value.length > (field.max ?? 100)) problems.push(`${field.label} has too many items.`);
        break;
      case "gallery":
        if (!Array.isArray(value) || value.some((item) => !item || typeof item !== "object" || typeof (item as { image?: unknown }).image !== "string")) problems.push(`${field.label} must be a list of photos.`);
        else if (value.length > 200) problems.push(`${field.label} can hold up to 200 photos.`);
        break;
      case "repeater":
        if (!Array.isArray(value) || value.some((item) => !item || typeof item !== "object")) problems.push(`${field.label} must be a list.`);
        else if (value.length > 100) problems.push(`${field.label} has too many rows.`);
        else for (const row of value as Record<string, unknown>[]) for (const sub of field.fields ?? []) {
          if (sub.type === "url" && row[sub.key] && !safeLink(row[sub.key])) problems.push(`${sub.label} in ${field.label} must start with https://.`);
          if (sub.type === "select" && row[sub.key] && sub.options && !sub.options.includes(String(row[sub.key]))) problems.push(`${sub.label} in ${field.label} has an unknown option.`);
        }
        break;
    }
  }
  if (forPublish) {
    if (def.key === "testimonials" && data.permission !== true) problems.push("Record the person's permission before publishing their quote.");
    if (def.key === "galleries" && data.photoConsent !== true) problems.push("Confirm photo consent before publishing this gallery.");
    if (def.key === "events" && data.registration === "External link" && !safeLink(data.registrationUrl)) problems.push("Add the external registration link.");
  }
  return problems;
}

/** Collapses an entry's data to plain words, for search in the CMS. */
export function searchableText(title: string, data: Record<string, unknown>) {
  const parts = [title];
  for (const value of Object.values(data)) {
    if (typeof value === "string" && !isMediaReference(value)) parts.push(value);
    else if (Array.isArray(value)) for (const item of value) if (typeof item === "string" && !isMediaReference(item)) parts.push(item);
  }
  return parts.join(" ").toLowerCase();
}
