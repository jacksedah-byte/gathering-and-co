/**
 * The company's positioning as a new events company, written once and used in three places:
 * the built-in wording (seeds and defaults), and a one-time update that brings the live CMS
 * content in line (applied by `contentUpdates.apply`; every change keeps a revision).
 */

export const HOME_HERO = {
  heroEyebrow: "Events company · Nairobi, Kenya",
  title: "Events for organisations, designed and delivered end to end.",
  lead: "We plan, design and run in-house and public events for companies and organisations: staff and leadership gatherings, conferences, convenings, launches and partner events. One team from the first idea to the follow-up, so your people can focus on the room.",
  heroProofPoints: ["One team, idea to event day", "Purpose before production", "In-house, public and partner events"],
  primaryActionLabel: "See what we do",
  primaryActionUrl: "/what-we-do",
  secondaryActionLabel: "Plan your event",
  secondaryActionUrl: "/start-a-project",
};

/** A short strip under the homepage hero: why an organisation should work with a new company. */
export const HOME_PROMISE = {
  location: "Homepage, directly under the top banner",
  eyebrow: "Why organisations work with us",
  heading: "A new company.",
  headingAccent: "Built on real rooms.",
  intro: "The Gathering & Co. was formalised after years of hands-on work on conferences, forums and talks. Here is what that means for your event.",
  items: [
    { label: "01", title: "End to end, or just one part", text: "Strategy, space and experience design, production, communications and partnerships under one roof. Or only the piece you need." },
    { label: "02", title: "The founding team on every project", text: "As a new company, the people you meet in the first conversation are the people who deliver your event." },
    { label: "03", title: "Purpose first", text: "We start with what your gathering needs to achieve, then design the space, programme and experience around it." },
    { label: "04", title: "Experience from real rooms", text: "Our founder and team bring experience from international conferences, forums and TEDx events, as consultants and as organiser and licensee." },
  ],
};

export const HOME_WORK = {
  eyebrow: "03 / Experience behind the company",
  heading: "Rooms we have",
  headingAccent: "helped build.",
  intro: "Before The Gathering & Co. was formalised, our founder and team worked on these gatherings as consultants and organisers. They shaped how we work today.",
};

export const HOME_PEOPLE = {
  eyebrow: "04 / The people behind it",
  heading: "A founding team",
  headingAccent: "with range.",
  intro: "A founding team of {count}, with experience across event delivery, journalism and production, marketing and partnerships, technology and operations. Trusted specialists join for each project.",
};

/** How each experience is credited, to say plainly what our part was. */
export const EXPERIENCE_CREDITS: Record<string, { role: string; attribution: string }> = {
  "generation-mental-health-conference": { role: "Consultancy by our founder, Jack Sedah Jr.", attribution: "Consultancy" },
  "africa-childcare-forum-2026": { role: "Consultancy on social media and live communications", attribution: "Consultancy" },
  "tedx-riara-university": { role: "Organised by our founder, Jack Sedah Jr., as organiser and licensee, with Riara University", attribution: "Organiser & licensee" },
};

/** The founder's note on Our Team. */
export const FOUNDER_STORY = {
  location: "Our Team, below the introduction (a note from the founder)",
  eyebrow: "A note from our founder",
  heading: "Why I started",
  headingAccent: "The Gathering & Co.",
  intro: "Jack Sedah Jr., Founder & Chief Executive Officer",
  body: [
    "Over the past few years I have worked on gatherings from different sides of the room: as the organiser and licensee of TEDxRiaraUniversity, and as a consultant on international conferences and forums.",
    "Each time, I saw the same thing. Organisations had a clear reason to bring people together, but the work was split across too many hands: one supplier for the venue, another for production, someone else for communications, and staff pulled away from their day jobs to hold it all together. The **purpose of the gathering** was often the first thing to get lost.",
    "I started The Gathering & Co. to change that. We begin with what your gathering needs to achieve. Then we design the space, the programme and the experience around it, and we stay with you from the first conversation to the follow-up after the event.",
    "We are a new company, and that works in your favour. The founding team is directly involved in every project, the people you meet are the people who deliver, and every event we take on matters to us.",
    "If you are planning a staff or leadership gathering, a conference, a launch or a convening, I would like to hear what you are bringing people together for.",
  ].join("\n\n"),
  buttonLabel: "Start a conversation",
  buttonUrl: "/start-a-project",
};
