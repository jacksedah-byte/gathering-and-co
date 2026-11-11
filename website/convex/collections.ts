/**
 * Content collections: the single source of truth for every repeatable kind of
 * content on the site (team members, experiences, events, articles and so on).
 *
 * This file is shared by the Convex backend (validation, seeding) and the
 * Next.js app (CMS editor, public pages), so it must stay free of imports.
 */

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
  group?: "Content" | "Details" | "Media" | "Registration" | "SEO";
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
  /** Public page that lists the items. */
  listPath?: string;
  /** Field shown under the title in CMS lists. */
  subtitleField?: string;
  /** Whether the CMS shows drag/reorder controls (otherwise sorted by a date field). */
  sortBy: "order" | { field: string; direction: "asc" | "desc" };
  fields: FieldDef[];
  seeds: SeedEntry[];
};

export type SeedEntry = { slug: string; title: string; data: Record<string, unknown> };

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
  "faqs",
] as const;

export type CollectionKey = (typeof COLLECTION_KEYS)[number];

export const ENTRY_STATUSES = ["Draft", "Review", "Scheduled", "Published", "Archived"] as const;
export type EntryStatus = (typeof ENTRY_STATUSES)[number];

const seo: FieldDef[] = [
  { key: "seoTitle", label: "Search title", type: "text", max: 70, group: "SEO", help: "Shown in Google results and browser tabs. Leave blank to use the title." },
  { key: "seoDescription", label: "Search description", type: "textarea", max: 170, group: "SEO", help: "One or two sentences for search results and link previews." },
  { key: "socialImage", label: "Link preview image", type: "image", group: "SEO", help: "Used when the page is shared on WhatsApp, LinkedIn and other apps. 1200 × 630 works best." },
];

export const EXPERIENCE_CATEGORIES = [
  "Conferences & Summits",
  "Policy & Institutional Convenings",
  "Youth & Community Events",
  "Cultural & Creative Experiences",
] as const;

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
    sortBy: "order",
    fields: [
      { key: "role", label: "Role or title", type: "text", required: true, max: 120 },
      { key: "group", label: "Show under", type: "select", options: ["Leadership", "Core team", "Advisors"], required: true, half: true },
      { key: "photo", label: "Portrait", type: "image", group: "Media", help: "A square or portrait photo. Leave empty to show initials." },
      { key: "shortBio", label: "Short bio", type: "textarea", required: true, max: 600 },
      { key: "note", label: "Small note under the bio", type: "text", max: 200, help: "Optional, e.g. “Portrait to be added when approved.”" },
      { key: "linkedin", label: "LinkedIn URL", type: "url", half: true },
      { key: "email", label: "Public email", type: "email", half: true },
    ],
    seeds: [
      {
        slug: "jack-sedah-jr",
        title: "Jack Sedah Jr.",
        data: {
          role: "Founder & Chief Executive Officer",
          group: "Leadership",
          shortBio:
            "Jack leads the vision, strategy and overall direction of The Gathering & Co. His responsibilities include company development, business relationships, partnerships, original platforms and executive project oversight.",
          note: "Portrait and additional biography details to be added when approved.",
        },
      },
      {
        slug: "marvin-dennis-omondi-oyoo",
        title: "Marvin Dennis Omondi Oyoo",
        data: {
          role: "Director of Operations & Event Production",
          group: "Leadership",
          shortBio: "Marvin leads operational planning, production logistics, coordination and event delivery.",
          note: "Personal background and portrait to be added when supplied and approved. No biography details are inferred.",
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
      { key: "attribution", label: "Attribution label", type: "text", required: true, half: true, help: "For example “Founder experience”. Keeps work honestly attributed." },
      { key: "description", label: "Short description", type: "textarea", required: true, max: 400 },
      { key: "role", label: "Role on the project", type: "text", required: true, max: 160 },
      { key: "place", label: "Location", type: "text", half: true, group: "Details" },
      { key: "date", label: "Dates", type: "text", half: true, group: "Details", placeholder: "13–15 October 2026" },
      { key: "responsibilities", label: "Scope of experience", type: "list", group: "Details", help: "One responsibility per line." },
      { key: "verifiedOutcomes", label: "Verified figures", type: "list", group: "Details", help: "Only figures you can verify, e.g. “300+ participants”." },
      { key: "coverImage", label: "Cover image", type: "image", group: "Media" },
      { key: "gallery", label: "Photo gallery", type: "reference", collection: "galleries", group: "Media" },
      { key: "testimonials", label: "Testimonials", type: "references", collection: "testimonials", group: "Details" },
      ...seo,
    ],
    seeds: [
      {
        slug: "generation-mental-health-conference",
        title: "Generation Mental Health Conference",
        data: {
          category: "Youth & Community Events",
          role: "Conference Chair",
          attribution: "Founder experience",
          description: "Bridging Voices, Building Futures: Youth Innovation in Mental Health.",
          responsibilities: ["Conference leadership", "Programme coordination", "Stakeholder engagement", "International convening"],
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
          role: "Event Social Media Lead",
          attribution: "Founder experience",
          description: "International conference and institutional convening.",
          responsibilities: ["Event communications", "Social media planning", "Content coordination", "Campaign planning", "Live event communications", "Digital audience engagement"],
        },
      },
      {
        slug: "tedx-riara-university",
        title: "TEDxRiaraUniversity",
        data: {
          category: "Conferences & Summits",
          role: "Organiser and TEDx licencee (previous individual experience)",
          attribution: "Founder experience",
          description: "An ideas event held in collaboration with Riara University, bringing together speakers, students and guests.",
          responsibilities: ["Event concept development", "Speaker coordination", "Programme planning", "Event organisation", "Event-related digital systems"],
          verifiedOutcomes: ["105 attendees", "In collaboration with Riara University"],
        },
      },
      {
        slug: "gor-mahia-book-launch",
        title: "Gor Mahia Book Launch",
        data: {
          category: "Cultural & Creative Experiences",
          role: "Event Management Team",
          attribution: "Founder experience",
          description: "Cultural book launch.",
          responsibilities: [],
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
      { key: "promise", label: "One-line promise", type: "text", required: true, max: 140, help: "Shown in the services list, e.g. “Find the reason before choosing the room.”" },
      { key: "lead", label: "Introduction", type: "textarea", required: true, max: 400, help: "Opens the service's own page." },
      { key: "work", label: "Typical work (short)", type: "text", max: 200, help: "A short line of examples, separated by ·" },
      { key: "scope", label: "Capabilities", type: "list", required: true, group: "Details", help: "One capability per line." },
      { key: "formats", label: "Relevant formats", type: "textarea", max: 300, group: "Details" },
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
      { key: "state", label: "Status line", type: "text", required: true, max: 140, help: "Be specific, e.g. “In development · Subject to licensing”." },
      { key: "theme", label: "Theme", type: "text", required: true, max: 120, half: true },
      { key: "nextEdition", label: "Next edition", type: "text", half: true, help: "Leave blank until a date is confirmed." },
      { key: "description", label: "Short description", type: "textarea", required: true, max: 400 },
      { key: "lead", label: "Page introduction", type: "textarea", required: true, max: 400 },
      { key: "themes", label: "Programme themes", type: "list", group: "Details" },
      { key: "note", label: "Status note", type: "textarea", max: 400, group: "Details", help: "Clarify licensing or affiliation status." },
      { key: "image", label: "Image", type: "image", group: "Media" },
      ...seo,
    ],
    seeds: [
      {
        slug: "fuckup-nights-nairobi",
        title: "FuckUp Nights Nairobi",
        data: {
          state: "In development · Subject to licensing and chapter arrangements",
          theme: "Failure, resilience & learning",
          description: "A proposed gathering for entrepreneurs, professionals and creatives to share the things that did not go to plan, and what they learned.",
          lead: "A proposed gathering centred on failure, entrepreneurship, professional setbacks, resilience and learning.",
          themes: ["Live storytelling", "Founder conversations", "Panel discussions", "Audience interaction", "Community networking"],
          note: "This is a concept only. It is not presented as an officially licensed or operating chapter.",
        },
      },
      {
        slug: "tedx-countdown",
        title: "TEDx Countdown",
        data: {
          state: "Proposed · Subject to permissions and licensing",
          theme: "Climate, ideas & action",
          description: "A climate-focused convening concept exploring innovation, policy, sustainability and the future. No authorisation or official affiliation is implied.",
          lead: "A climate-focused convening concept exploring climate action, innovation, sustainability and the future.",
          themes: ["Climate innovation", "Climate policy", "Energy transitions", "Cities and sustainability", "Food systems", "Youth-led climate solutions"],
          note: "No official TED or Countdown branding, affiliation or authorisation is implied.",
        },
      },
      {
        slug: "the-gathering-summit",
        title: "The Gathering Summit",
        data: {
          state: "In development · Proposed platform",
          theme: "Ideas · People · Systems · Futures",
          description: "A proposed flagship convening for people working across institutions, enterprise, leadership and the future.",
          lead: "Ideas. People. Systems. Futures. A proposed flagship convening across leadership, institutions, enterprise and human futures.",
          themes: ["Power Room · Leadership, governance and institutions", "Intelligence Room · Technology, research and emerging ideas", "Enterprise Room · Business, investment and opportunity", "Human Futures Room · Society, culture and communities"],
          note: "These are proposed programme spaces, not established event editions. No edition date is confirmed.",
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
      { key: "excerpt", label: "Excerpt", type: "textarea", required: true, max: 300, help: "Shown in the article list and link previews." },
      { key: "body", label: "Article", type: "richtext", required: true, help: "Use a blank line between paragraphs, ## for a heading, - for a bullet, **bold** and [link text](https://…)." },
      { key: "coverImage", label: "Cover image", type: "image", group: "Media" },
      ...seo,
    ],
    seeds: [],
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
      { key: "summary", label: "Summary", type: "textarea", required: true, max: 400 },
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
      { key: "gallery", label: "Photo gallery", type: "reference", collection: "galleries", group: "Media" },
      { key: "registration", label: "Registration", type: "select", options: ["None", "On this site", "External link"], required: true, group: "Registration" },
      { key: "registrationUrl", label: "External registration link", type: "url", group: "Registration", help: "Only used with “External link”." },
      { key: "capacity", label: "Capacity", type: "number", half: true, group: "Registration", help: "Leave blank for no limit." },
      { key: "waitlist", label: "Offer a waitlist when full", type: "boolean", half: true, group: "Registration" },
      { key: "registrationClosesAt", label: "Registration closes", type: "datetime", half: true, group: "Registration" },
      { key: "confirmationMessage", label: "Confirmation message", type: "textarea", max: 600, group: "Registration", help: "Shown after registering and included in the confirmation email." },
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
      { key: "bio", label: "Bio", type: "textarea", max: 800 },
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
      { key: "description", label: "Description", type: "textarea", max: 400 },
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
      { key: "quote", label: "Quote", type: "textarea", required: true, max: 600 },
      { key: "person", label: "Name", type: "text", required: true, half: true },
      { key: "role", label: "Role", type: "text", half: true },
      { key: "organisation", label: "Organisation", type: "text", half: true },
      { key: "photo", label: "Photo", type: "image", group: "Media" },
      { key: "permission", label: "This person agreed to be quoted publicly", type: "boolean", required: true, help: "Required before publishing." },
      { key: "permissionNote", label: "How permission was given", type: "text", max: 200, placeholder: "Email of 12 March 2026" },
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
      { key: "summary", label: "Summary", type: "textarea", required: true, max: 300 },
      { key: "benefits", label: "Benefits", type: "list", required: true, help: "One benefit per line." },
      { key: "ctaLabel", label: "Button label", type: "text", placeholder: "Discuss this package", half: true },
      { key: "prospectus", label: "Prospectus download", type: "reference", collection: "downloads", half: true },
    ],
    seeds: [],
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
      { key: "category", label: "Category", type: "select", options: ["Capability statement", "Sponsorship", "Media kit", "Report", "Other"], required: true, half: true },
      { key: "file", label: "File", type: "file", required: true, half: true, help: "PDF, Word, PowerPoint, Excel or ZIP, up to 50 MB." },
      { key: "description", label: "Description", type: "textarea", max: 300 },
      { key: "coverImage", label: "Cover image", type: "image", group: "Media" },
    ],
    seeds: [],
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
      { key: "excerpt", label: "Excerpt", type: "textarea", required: true, max: 300 },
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
      { key: "summary", label: "Summary", type: "textarea", required: true, max: 400 },
      { key: "description", label: "Full description", type: "richtext", required: true },
      ...seo,
    ],
    seeds: [],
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
      { key: "answer", label: "Answer", type: "textarea", required: true, max: 1500 },
    ],
    seeds: [],
  },
};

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
