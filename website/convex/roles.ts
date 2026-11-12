/**
 * Open collaborator roles shown on Work With Us. The page lists each role
 * briefly; the full description lives in a PDF at /downloads/roles/<slug>.pdf
 * (generated from this file), alongside the Rules of Engagement.
 */
export type Role = {
  slug: string;
  title: string;
  /** Matches an option in the collaborator form's "Professional area". */
  area: string;
  kind: "Project role" | "Volunteer";
  reportsTo: string;
  summary: string;
  about: string;
  responsibilities: string[];
  bring: string[];
  niceToHave: string[];
};

const DIRECTOR_OPS = "Director of Operations & Event Production";
const FOUNDER = "Founder & Chief Executive Officer";
const HEAD_PARTNERSHIPS = "Head of Partnerships & Sponsorships";

export const ROLES: Role[] = [
  {
    slug: "event-production-coordinator",
    title: "Event Production Coordinator",
    area: "Event production",
    kind: "Project role",
    reportsTo: DIRECTOR_OPS,
    summary: "Turns the plan into a working event: suppliers, run sheets, set-up and the moments in between.",
    about: "You will help translate an approved event concept into a production plan that works on the day. You keep suppliers, timelines and technical requirements moving, and you are on the ground to make sure the room, the stage and the run of show come together as designed.",
    responsibilities: [
      "Build and maintain production schedules, run sheets and cue sheets for each event.",
      "Coordinate venues and suppliers, including AV, staging, décor, furniture and catering, against agreed briefs and budgets.",
      "Confirm technical requirements with speakers, performers and partners ahead of time.",
      "Lead or support load-in, set-up, rehearsals and load-out on event days.",
      "Track production decisions, changes and supplier commitments so nothing is lost between meetings.",
      "Flag risks early and propose practical alternatives when plans change.",
      "Contribute to post-event reviews and production records.",
    ],
    bring: [
      "Experience coordinating events, productions or live activations, in a paid, volunteer or student-led setting.",
      "A calm, organised way of working under time pressure.",
      "Comfort working with suppliers and venue teams and holding them to what was agreed.",
      "Clear written communication and careful attention to detail.",
      "Availability for long days around event dates, including some evenings and weekends.",
    ],
    niceToHave: [
      "Working knowledge of AV, staging or lighting.",
      "An existing network of reliable Nairobi suppliers.",
    ],
  },
  {
    slug: "operations-logistics-coordinator",
    title: "Operations & Logistics Coordinator",
    area: "Operations",
    kind: "Project role",
    reportsTo: DIRECTOR_OPS,
    summary: "Keeps the moving parts aligned: logistics, transport, accreditation, materials and event-day operations.",
    about: "You make sure the practical side of every gathering works. From movement plans and materials to accreditation and check-in, you look after the logistics that guests never notice when they are done well.",
    responsibilities: [
      "Plan and track logistics for each event, including transport, deliveries, accommodation blocks and materials.",
      "Prepare accreditation, badges, signage and registration desk set-up.",
      "Coordinate check-in, guest flow and room changes on the day.",
      "Maintain inventories of event materials and equipment before and after each event.",
      "Keep operational checklists current and confirm that each item is closed.",
      "Work with the production and guest experience teams so plans line up.",
    ],
    bring: [
      "Experience in event operations, logistics, administration or a similar hands-on role.",
      "Strong organisation, follow-through and comfort with spreadsheets and checklists.",
      "Problem-solving on the spot, with good judgement about when to escalate.",
      "Reliable, punctual and able to coordinate others respectfully.",
    ],
    niceToHave: [
      "A valid driving licence.",
      "Experience with event registration or check-in systems.",
    ],
  },
  {
    slug: "programme-content-developer",
    title: "Programme & Content Developer",
    area: "Programme development",
    kind: "Project role",
    reportsTo: FOUNDER,
    summary: "Shapes what happens in the room: themes, sessions, speakers and formats that serve the purpose of the gathering.",
    about: "You help design the substance of a gathering. Working from the event's purpose and audience, you research themes, propose session formats and speakers, and develop the briefs that help everyone on stage contribute well.",
    responsibilities: [
      "Research themes, context and audiences for conferences, convenings and dialogues.",
      "Propose programme structures, session formats and running orders.",
      "Identify, research and help approach speakers, panellists and contributors.",
      "Write speaker briefs, session notes and programme copy.",
      "Coordinate with facilitators and moderators on the flow of each session.",
      "Capture key insights and outcomes for post-event reports.",
    ],
    bring: [
      "Strong research and writing skills, and the ability to turn complex ideas into clear sessions.",
      "Interest in policy, development, business, culture or the themes our gatherings address.",
      "Confidence in contacting senior people professionally.",
      "Good judgement about balance, representation and different perspectives.",
    ],
    niceToHave: [
      "Experience organising conferences, dialogues, debates or academic events.",
      "Networks in Kenya's policy, business, creative or development sectors.",
    ],
  },
  {
    slug: "facilitator-moderator",
    title: "Facilitator & Moderator",
    area: "Facilitation and moderation",
    kind: "Project role",
    reportsTo: FOUNDER,
    summary: "Guides conversations, panels and workshops so every voice counts and the session reaches its purpose.",
    about: "You lead people through the moments that matter most: panels, roundtables, workshops and plenaries. You prepare thoroughly, keep conversations focused and fair, and help each session end with something useful.",
    responsibilities: [
      "Prepare with the programme team, including session objectives, speaker research and question plans.",
      "Moderate panels, fireside chats and plenary sessions.",
      "Facilitate workshops, roundtables and participatory sessions.",
      "Manage time, transitions and audience participation respectfully.",
      "Handle difficult moments and differing views with composure.",
      "Share notes and key takeaways after each session.",
    ],
    bring: [
      "Experience moderating, facilitating, presenting or hosting before an audience.",
      "Strong listening, synthesis and questioning skills.",
      "Neutrality and fairness, especially on sensitive topics.",
      "Excellent spoken English. Kiswahili is a strong advantage.",
    ],
    niceToHave: [
      "Facilitation training or a recognised facilitation method.",
      "Examples or recordings of sessions you have led.",
    ],
  },
  {
    slug: "communications-social-media-lead",
    title: "Communications & Social Media Lead",
    area: "Communications",
    kind: "Project role",
    reportsTo: FOUNDER,
    summary: "Tells the story before, during and after each gathering, across social media, email and the press.",
    about: "You plan and deliver the communications that bring people to our gatherings and carry their impact further. You write, schedule and cover events live, always in our voice and within what has been approved.",
    responsibilities: [
      "Plan communications calendars for each event and for the company.",
      "Write and schedule social media posts, newsletters, announcements and web copy.",
      "Cover events live, including posts, stories, short videos and speaker highlights.",
      "Coordinate with photographers, videographers and designers on assets.",
      "Prepare press releases and media notes for approval.",
      "Track reach and engagement and summarise results after each campaign.",
    ],
    bring: [
      "Experience running social media or communications for an organisation, event or campaign.",
      "Excellent writing and an eye for tone, accuracy and detail.",
      "Confidence with the main platforms, scheduling tools and basic content creation.",
      "Sound judgement about what can be shared publicly and when.",
    ],
    niceToHave: [
      "Live event coverage experience.",
      "Media relations or press experience.",
    ],
  },
  {
    slug: "photographer-videographer",
    title: "Photographer & Videographer",
    area: "Photography and videography",
    kind: "Project role",
    reportsTo: FOUNDER,
    summary: "Captures the people, moments and atmosphere of each gathering, and delivers images and films on time.",
    about: "You document our gatherings with care. You capture what happened and how it felt, respect guests' consent, and deliver edited images and short films that the team, partners and guests can use.",
    responsibilities: [
      "Agree a shot list and coverage plan with the team before each event.",
      "Photograph and/or film sessions, speakers, guests, details and atmosphere.",
      "Respect consent and no-photography requests at all times.",
      "Deliver selected, edited images and clips within the agreed turnaround.",
      "Produce highlight reels or short social edits where briefed.",
      "Organise and hand over files in the agreed format and folder structure.",
    ],
    bring: [
      "A portfolio of event, documentary or people photography or video.",
      "Your own reliable equipment, with backups for event days.",
      "Discretion and professionalism in rooms with senior guests.",
      "Ability to edit and deliver to deadline.",
    ],
    niceToHave: [
      "Drone, livestream or multi-camera experience.",
      "Audio recording for interviews.",
    ],
  },
  {
    slug: "designer-creative-lead",
    title: "Designer & Creative Lead",
    area: "Design and creative direction",
    kind: "Project role",
    reportsTo: FOUNDER,
    summary: "Gives each gathering its look and feel, from identities and stage visuals to print, signage and digital assets.",
    about: "You design how our gatherings look and feel, within The Gathering & Co. brand and our clients' brands. You turn creative direction into finished assets that work on screen, on stage and in print.",
    responsibilities: [
      "Develop event identities, visual concepts and creative directions.",
      "Design digital assets, including social graphics, banners, email headers and presentations.",
      "Design print and environmental assets, such as signage, backdrops, badges and programmes.",
      "Prepare print-ready and screen-ready files to supplier specifications.",
      "Keep work consistent with brand guidelines.",
      "Work with production on stage visuals and branding in the venue.",
    ],
    bring: [
      "A strong design portfolio with event, brand or campaign work.",
      "Professional skill in standard design tools.",
      "Understanding of print production and file preparation.",
      "Ability to take feedback and iterate quickly.",
    ],
    niceToHave: [
      "Motion design or basic video editing.",
      "Experience with spatial or exhibition design.",
    ],
  },
  {
    slug: "partnerships-sponsorship-associate",
    title: "Partnerships & Sponsorship Associate",
    area: "Partnerships",
    kind: "Project role",
    reportsTo: HEAD_PARTNERSHIPS,
    summary: "Builds the relationships that make gatherings possible: sponsors, institutions, media and community partners.",
    about: "You help find and look after the organisations that partner with our gatherings. You research prospects, prepare proposals and keep track of every commitment, so partners get what was promised.",
    responsibilities: [
      "Research and map potential sponsors, institutional, media and community partners.",
      "Prepare tailored partnership proposals and presentations for approval.",
      "Support outreach, meetings and follow-up with prospective partners.",
      "Track partner commitments, deliverables and recognition through each event.",
      "Prepare partner reports after events.",
      "Keep partner records accurate and up to date.",
    ],
    bring: [
      "Experience in partnerships, business development, fundraising, sales or account management.",
      "Strong written and verbal communication and professional presence.",
      "Organisation and persistence in follow-up.",
      "Integrity in representing the company and its commitments accurately.",
    ],
    niceToHave: [
      "Existing networks with corporates, foundations, development partners or media in Kenya.",
      "Experience writing proposals or grant applications.",
    ],
  },
  {
    slug: "guest-experience-protocol-lead",
    title: "Guest Experience & Protocol Lead",
    area: "Guest experience",
    kind: "Project role",
    reportsTo: DIRECTOR_OPS,
    summary: "Makes sure every guest, speaker and VIP is welcomed, informed and looked after from arrival to departure.",
    about: "You look after the people in the room. You design and lead the guest journey, manage VIP and speaker hospitality, and make sure protocol is observed so every guest feels expected and well cared for.",
    responsibilities: [
      "Plan the guest journey, including arrival, registration, seating, breaks and departure.",
      "Lead ushers and hospitality teams and brief them before each event.",
      "Manage VIP, speaker and dignitary arrivals, green rooms and protocol.",
      "Handle guest questions, special requirements and accessibility needs.",
      "Resolve issues on the day calmly and discreetly.",
      "Gather guest feedback for post-event review.",
    ],
    bring: [
      "Experience in hospitality, protocol, guest relations or front-of-house roles.",
      "Warmth, composure and excellent interpersonal skills.",
      "Ability to lead and brief a team of ushers or volunteers.",
      "Understanding of protocol for senior officials and VIPs.",
    ],
    niceToHave: [
      "Experience at diplomatic, government or corporate events.",
      "First aid training.",
    ],
  },
  {
    slug: "event-volunteer",
    title: "Event Volunteer",
    area: "Volunteer",
    kind: "Volunteer",
    reportsTo: "Event lead for each gathering",
    summary: "Joins the team on event days to welcome guests, support sessions and help the gathering run smoothly.",
    about: "Volunteers are part of the team that makes each gathering work. You help with registration, ushering, sessions and logistics, gain hands-on event experience and meet people across sectors.",
    responsibilities: [
      "Attend the volunteer briefing before each event.",
      "Support registration, ushering, information desks and guest flow.",
      "Assist session rooms, speakers and the production team as directed.",
      "Help with set-up and close-down.",
      "Represent The Gathering & Co. courteously and follow your lead's instructions.",
    ],
    bring: [
      "Reliability and punctuality.",
      "A friendly, helpful attitude and willingness to learn.",
      "Availability for the briefing and the full event day or shift.",
      "Respect for guests' privacy and for the rules of engagement.",
    ],
    niceToHave: [
      "Previous volunteering at events, conferences or campus activities.",
      "Additional languages.",
    ],
  },
];

export const SITE_ORIGIN = "https://thegatheringandco.online";
export const RULES_OF_ENGAGEMENT_PDF = "/downloads/roles/rules-of-engagement.pdf";
export const rolePdf = (slug: string) => `/downloads/roles/${slug}.pdf`;

/** The full role description in the CMS's simple formatting. */
export function roleDescription(role: Role) {
  return [
    "## About the role",
    role.about,
    "## What you will do",
    role.responsibilities.map((item) => `- ${item}`).join("\n"),
    "## What you bring",
    role.bring.map((item) => `- ${item}`).join("\n"),
    "## Good to have",
    role.niceToHave.map((item) => `- ${item}`).join("\n"),
    "## How we work together",
    role.kind === "Volunteer"
      ? "Volunteers are confirmed per event, with a briefing that sets out the shift, responsibilities and lead. Volunteering is unpaid and does not create employment."
      : "This is a project-based engagement, not employment. For each project we agree the scope, dates, deliverables and fee in a written engagement letter before work begins.",
    `Everyone who works with us follows our [rules of engagement](${RULES_OF_ENGAGEMENT_PDF}). This role reports to the ${role.reportsTo}.`,
  ].join("\n\n");
}
