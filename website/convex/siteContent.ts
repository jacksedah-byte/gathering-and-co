/**
 * Website copy that seeds the CMS: service and platform detail, FAQs,
 * partnership packages and the first Insights articles. Everything here can
 * be edited in the CMS once a collection has been opened there.
 * Dependency-free so collections.ts can import it.
 */

type Data = Record<string, unknown>;

export const SERVICE_DETAILS: Record<string, Data> = {
  "event-strategy": {
    overview:
      "Most events go wrong long before the day itself: the purpose is vague, the audience is too broad or the format does not fit what needs to happen. We start by getting those decisions right.\n\nWe work with you to define what the gathering must achieve, who needs to be in the room and what they should leave with. From there we shape the concept, name and theme, choose the right format and build a programme and audience journey that serve the purpose from the first invitation to the follow-up.\n\nThe result is a clear plan your team, partners and sponsors can get behind, whether you deliver it with us or on your own.",
    audiences: [
      "Organisations planning a new conference, summit or forum",
      "Institutions turning a policy priority into a convening",
      "Companies planning a launch or flagship event",
      "Teams refreshing an annual event that has lost its edge",
    ],
    deliverables: [
      "Event concept and positioning",
      "Objectives and measures of success",
      "Audience profile and invitation strategy",
      "Format recommendation",
      "Name, theme and creative direction",
      "Programme outline and audience journey",
    ],
  },
  "conferences-and-convenings": {
    overview:
      "Conferences and convenings bring institutions, ideas and people together around subjects that matter. They need a programme with substance, speakers who are well prepared and a room where people actually talk to each other.\n\nWe design and coordinate conferences, summits, policy dialogues, stakeholder consultations, roundtables and forums, from the programme and speaker line-up to registration, guest experience and reporting. We pay close attention to protocol, the balance of voices on stage and the time between sessions, where many of the most useful conversations happen.\n\nOur team has delivered international convenings with participants from more than 25 countries, and we bring that experience to gatherings of every size.",
    audiences: [
      "Government agencies and public institutions",
      "Development partners, NGOs and foundations",
      "Universities and research institutions",
      "Associations, networks and industry bodies",
      "Companies hosting sector or stakeholder events",
    ],
    deliverables: [
      "Programme design and session formats",
      "Speaker and moderator coordination",
      "Registration and delegate management",
      "Protocol and VIP management",
      "Session notes and rapporteuring",
      "Post-event report",
    ],
  },
  "event-management-and-production": {
    overview:
      "A good plan only counts if it works on the day. Event management and production is where we turn a concept into reliable delivery: budgets, suppliers, venues, timelines, crews and the run of show.\n\nWe build a production plan for every event and manage it end to end, covering venue sourcing, AV and staging, décor, catering, transport, accreditation, volunteers and event-day operations, with one team accountable for bringing it all together.\n\nOn the day we run operations from load-in to close, keeping the programme on time and handling the unexpected calmly, so you can focus on your guests.",
    audiences: [
      "Clients with a confirmed event who need a delivery partner",
      "Organisations without an in-house events team",
      "Teams running several events in a year",
      "Partners who need production for one programme or venue",
    ],
    deliverables: [
      "Production plan, budget and timeline",
      "Venue and supplier sourcing and management",
      "AV, staging and technical production",
      "Run sheets and cue sheets",
      "Crew, usher and volunteer management",
      "Event-day operations and close-out",
    ],
  },
  "brand-experiences": {
    overview:
      "People remember the brands they experience, not only the ones they see. Brand experiences and activations give organisations a way to meet their audiences in person and leave a lasting impression.\n\nWe create launches, activations, corporate experiences and showcases built around one clear idea and one clear audience. We design the concept and the guest journey, coordinate production and partners, and make sure the moment is captured and shared well beyond the day.\n\nEvery activation is measured against what it set out to do, whether that is awareness, engagement, sales conversations or stronger relationships.",
    audiences: [
      "Brands launching a product or service",
      "Companies hosting clients, partners or staff",
      "Creative and cultural organisations showcasing work",
      "Organisations running public engagement campaigns",
    ],
    deliverables: [
      "Activation concept and creative direction",
      "Guest journey and experience design",
      "Production and supplier coordination",
      "Staffing and brand ambassadors",
      "Content capture and amplification",
      "Results summary",
    ],
  },
  "partnerships-and-community": {
    overview:
      "The right partners make a gathering stronger. They bring resources, reach, credibility and communities that would not otherwise be in the room. Building those partnerships well takes clarity and follow-through.\n\nWe help you identify and approach sponsors, institutions, media and community partners, shape proposals around what each partner wants to achieve, and agree commitments in writing. During the event we coordinate recognition and activations, and afterwards we report back so every partner can see what their support made possible.\n\nThis work is led by our Head of Partnerships & Sponsorships, so each partner has one consistent point of contact from the first conversation to the final report.",
    audiences: [
      "Event owners looking for sponsors and partners",
      "Organisations engaging communities around a programme",
      "Brands and institutions exploring event sponsorship",
      "Networks building long-term partner relationships",
    ],
    deliverables: [
      "Partnership strategy and prospect list",
      "Sponsorship packages and proposals",
      "Outreach and negotiation support",
      "Partner recognition and activation plans",
      "Community engagement plan",
      "Partner reports after the event",
    ],
  },
  "event-communications": {
    overview:
      "A gathering reaches far beyond the room when its story is told well before, during and after the day. Good communications build attendance, give partners visibility and turn one event into lasting content.\n\nWe plan and run event communications: campaigns and announcements, social media, speaker and partner content, live coverage, photography and video, and post-event reporting. Everything is written in your voice and approved before it goes out.\n\nWe have led social media and live coverage for an international forum, and we bring the same discipline to every event we support.",
    audiences: [
      "Event owners building attendance and awareness",
      "Partners and sponsors who need visibility",
      "Organisations without a dedicated communications team",
      "Conferences that need live coverage and reporting",
    ],
    deliverables: [
      "Communications plan and calendar",
      "Campaign and announcement copy",
      "Social media content and scheduling",
      "Live event coverage",
      "Photography and video coordination",
      "Post-event report and content pack",
    ],
  },
  "moderation-and-speaking": {
    overview:
      "A strong moderator can make an ordinary panel memorable, and a weak one can lose the room. Our leadership team spends its working life designing programmes, briefing speakers and running sessions, so we know what a good session needs from the person holding the microphone.\n\nYou can book Jack, Marvin or Loraine to moderate a panel or fireside chat, host your programme as MC, give a talk or join a panel as a speaker. We prepare properly: we read the brief, speak with the panellists beforehand, plan the questions and keep time on the day, so your speakers shine and the audience stays with them.\n\nThis service can be booked on its own or as part of an event we deliver.",
    audiences: [
      "Conference and summit organisers looking for a moderator or MC",
      "Institutions hosting policy dialogues and roundtables",
      "Universities and youth programmes looking for speakers",
      "Companies hosting launches, panels and client events",
    ],
    deliverables: [
      "A pre-event call to understand the session and audience",
      "Briefings with panellists or co-speakers",
      "A prepared question plan or talk outline",
      "Confident hosting, timekeeping and audience Q&A on the day",
      "A short summary of key points after the session, on request",
    ],
  },
};

export const PLATFORM_DETAILS: Record<string, Data> = {
  "the-gathering-summit": {
    overview:
      "The Gathering Summit is our flagship convening: a meeting place for the people shaping Kenya's and Africa's institutions, enterprises and communities. It is built around four rooms, each focused on a different part of the future we are building together.\n\nRather than a long run of panels, the Summit is designed for conversation. Each room combines short talks, working sessions and small-group discussions, and the day closes with commitments participants carry forward.\n\n## Who it is for\n- Leaders in government, business and civil society\n- Founders, investors and innovators\n- Researchers, creatives and community builders\n- Young professionals shaping what comes next\n\n## Get involved\nWe are building the first edition with partners, speakers and institutions who share its ambition. Write to partnerships@thegatheringandco.online to talk about partnering, speaking or hosting a room.",
  },
  "fuckup-nights-nairobi": {
    overview:
      "FuckUp Nights is a global movement in which entrepreneurs and professionals share stories of failure and what those failures taught them. We are working to bring a licensed chapter to Nairobi.\n\nEach night features three or four speakers, each with a few minutes to tell the story of something that did not work out, followed by questions from the audience and time to connect. The format is candid, often funny and always useful.\n\n## Who it is for\n- Founders and entrepreneurs at every stage\n- Professionals and creatives who have taken risks\n- Anyone who wants to learn from what did not go to plan\n\n## Get involved\nIf you would like to speak at, host or partner on an edition in Nairobi, write to hello@thegatheringandco.online.",
  },
  "tedx-countdown": {
    overview:
      "TEDx Countdown events bring communities together around ideas and action on climate change, as part of TED's global Countdown initiative. We are proposing an event in Nairobi focused on the solutions being built in Kenya and across Africa.\n\nThe programme would cover climate innovation, policy, energy, cities, food systems and the work of young people already leading change, with talks followed by conversations about what participants can do next.\n\n## Who it is for\n- Climate innovators, researchers and practitioners\n- Policy makers and development partners\n- Students and young climate leaders\n- Businesses committed to sustainability\n\n## Get involved\nWe welcome conversations with speakers, partners and institutions working on climate action. Write to partnerships@thegatheringandco.online.",
  },
};

const faq = (slug: string, title: string, topic: string, answer: string) => ({ slug, title, data: { topic, answer } });

export const FAQ_SEEDS = [
  faq("what-do-you-do", "What does The Gathering & Co. do?", "General", "We are an event strategy and experiences company based in Nairobi. We plan, design and deliver conferences, convenings, brand experiences and community gatherings, and we help with partnerships, sponsorship and event communications. We can take on a whole event or one part of it."),
  faq("where-do-you-work", "Where are you based, and where do you work?", "General", "We are based in Nairobi and work across Kenya and the region. Recent work includes the Africa Childcare Forum 2026 in Mombasa."),
  faq("event-size", "What size of events do you work on?", "General", "From roundtables of a few dozen people to conferences of several hundred. We shape the team and suppliers around the scale of each project."),
  faq("how-early", "How early should we contact you?", "General", "As early as you can. For conferences and large events, three to six months gives time to plan properly. For smaller gatherings a few weeks can work. Tell us your date and we will be straightforward about what is possible."),
  faq("pricing", "How do you price your work?", "General", "Every project is different, so we quote once we understand the scope. After a first conversation we send a written proposal with the scope, timeline and fees. You can share an indicative budget in the project form to help us suggest the right approach."),
  faq("part-of-event", "Can you deliver just part of an event?", "Events", "Yes. Some clients ask us for strategy and programme design only; others need production, communications or partnerships. We can take on one part or the whole event."),
  faq("existing-suppliers", "Can you work with our venue and suppliers?", "Events", "Yes. We are happy to work with venues and suppliers you already use, and we can recommend trusted partners where you need them."),
  faq("hybrid", "Do you run hybrid and online events?", "Events", "Yes. We coordinate livestreaming, online registration and remote speakers with specialist technical partners."),
  faq("how-to-register", "How do I register for one of your events?", "Registrations", "Open the event on our Events page and complete the registration form. You will receive a confirmation email with your registration code."),
  faq("cancel-registration", "How do I cancel my registration?", "Registrations", "Use the cancellation link in your confirmation email. This frees your place for someone on the waitlist."),
  faq("event-full", "What happens if an event is full?", "Registrations", "If a waitlist is open you can join it, and we will email you if a place becomes available."),
  faq("sponsor", "How can my organisation sponsor or partner on an event?", "Partnerships", "Write to partnerships@thegatheringandco.online or use the form on our Partnerships page. Our Head of Partnerships & Sponsorships will get back to you to understand your goals and suggest the right opportunity. You can also download our partnership prospectus."),
  faq("partner-benefits", "What do partners receive?", "Partnerships", "Each partnership is shaped individually. Depending on the level, it can include visibility across the event and its communications, a role in the programme, hosted moments with guests, content you can use and a report after the event. Everything is agreed in writing before it is announced."),
  faq("in-kind", "Do you accept in-kind partnerships?", "Partnerships", "Yes. Venues, services, media and community partners can contribute in kind, with recognition matched to the value of the contribution."),
  faq("hiring", "Are you hiring?", "Working with us", "We work with collaborators project by project. See the open roles on our Work With Us page, where you can read each role description and express interest."),
  faq("volunteers", "Do you take volunteers?", "Working with us", "Yes. Event volunteers help with registration, ushering and sessions, and gain hands-on experience. Express interest on our Work With Us page and choose Volunteer as your area."),
  faq("collaborator-pay", "How are collaborators paid?", "Working with us", "Collaborators are engaged per project, with the scope and fee agreed in a written engagement letter before work begins. Volunteering is unpaid. Read our rules of engagement for details."),
];

export const PACKAGE_SEEDS = [
  {
    slug: "headline-partner",
    title: "Headline Partner",
    data: {
      price: "On request",
      highlighted: true,
      summary: "The lead partner for a gathering, with the most prominent presence before, during and after the event.",
      benefits: [
        "Recognition as headline partner across all event communications",
        "A speaking or hosting role in the programme, where it serves the audience",
        "Premium brand presence at the venue",
        "Guest invitations and a hosted moment",
        "Photography, content and a post-event report",
      ],
      ctaLabel: "Discuss headline partnership",
    },
  },
  {
    slug: "programme-partner",
    title: "Programme Partner",
    data: {
      price: "On request",
      summary: "Support a session, room or track that matches your organisation's focus and audience.",
      benefits: [
        "Named partner of a session, room or track",
        "Recognition in the programme and announcements",
        "Branding in the partnered space",
        "Guest invitations",
        "Post-event summary",
      ],
    },
  },
  {
    slug: "supporting-partner",
    title: "Supporting Partner",
    data: {
      price: "On request",
      summary: "Visible support for a gathering and the community around it.",
      benefits: [
        "Logo recognition in event communications and at the venue",
        "Recognition in the event programme",
        "Guest invitations",
        "Thanks in post-event communications",
      ],
    },
  },
  {
    slug: "in-kind-community-partner",
    title: "In-kind & Community Partner",
    data: {
      price: "Value in kind",
      summary: "Venues, services, media reach or community networks that help a gathering happen.",
      benefits: [
        "Recognition matched to the value of your contribution",
        "Credit in communications and at the venue",
        "Opportunities to engage your community",
        "Post-event summary",
      ],
    },
  },
];

export const INSIGHT_SEEDS = [
  {
    slug: "every-gathering-needs-a-reason",
    title: "Every gathering needs a reason",
    data: {
      category: "The Art of Gathering",
      publishedOn: "2026-11-12",
      tags: ["Event strategy", "Purpose"],
      excerpt: "Before the venue, the speakers or the date, a good event starts with one question: what needs to happen because these people came together?",
      body:
        "Most event planning starts with logistics: a date, a venue, a guest list. Those decisions matter, but they are much easier, and much better, once you know why the gathering exists.\n\n## Start with what needs to happen\nAsk what should be different once the event is over. A decision made, a relationship started, a policy discussed with the people it affects, a product understood. If you cannot say it in one sentence, the event will struggle to deliver it.\n\n## Decide who needs to be in the room\nA clear purpose tells you who to invite, and just as importantly who not to. A smaller room of the right people often achieves more than a full hall.\n\n## Design every moment around the purpose\nOnce the reason is clear, every choice has a test. Does this session, this format or this break help people do what they came to do? If not, change it.\n\n## Plan what people take with them\nThe best gatherings leave something behind: a commitment, a contact, a report, a next step. Plan the follow-up before the event, not after it.\n\nThis is how we start every project at The Gathering & Co. If you are planning a gathering and want to talk through its purpose, [start a conversation](/start-a-project).",
    },
  },
  {
    slug: "what-sponsors-look-for",
    title: "What sponsors look for in an event partnership",
    data: {
      category: "Partnerships & Communities",
      publishedOn: "2026-11-05",
      tags: ["Sponsorship", "Partnerships"],
      excerpt: "Logos on a banner are rarely enough. Sponsors want a clear audience, a genuine role and proof of what their support made possible.",
      body:
        "Organisations are approached for sponsorship all the time. The proposals that succeed are the ones that make it easy to say yes.\n\n## A clear audience\nSponsors want to know exactly who will be in the room and why that matters to them. Describe your audience specifically, not just by size.\n\n## A genuine role\nThe strongest partnerships give sponsors something meaningful to contribute, whether that is a session, an experience for guests or expertise the audience will value. Recognition alone is easy to ignore.\n\n## Commitments in writing\nAgree what the partner will receive, and when, before anything is announced. Clarity at the start prevents disappointment later.\n\n## Proof afterwards\nA short report with photographs, reach and what the partnership made possible is often what turns a one-off sponsor into a long-term partner.\n\nOur Head of Partnerships & Sponsorships leads this work for every gathering we deliver. To explore a partnership, visit our [Partnerships page](/partnerships).",
    },
  },
  {
    slug: "planning-a-conference-in-nairobi",
    title: "Planning a conference in Nairobi: where to begin",
    data: {
      category: "Conferences & Convenings",
      publishedOn: "2026-10-29",
      tags: ["Conferences", "Planning", "Nairobi"],
      excerpt: "A practical starting point for organisations planning a conference or forum in Nairobi, from timelines to the details that are easy to miss.",
      body:
        "Nairobi is one of the region's busiest convening cities, which is good news for choice and a reason to plan early.\n\n## Give yourself time\nFor a conference of a few hundred people, aim to start planning three to six months ahead. Popular venues and dates go quickly, especially around regional and international events.\n\n## Choose the venue for the programme\nPick a venue that suits how people will spend the day: plenary space, breakout rooms, places to talk during breaks and good access for guests with disabilities. Check transport and parking too.\n\n## Plan for international guests\nIf delegates are travelling, allow time for visas and travel arrangements, share clear joining instructions and plan airport and hotel transfers where needed.\n\n## Get protocol right\nSenior officials and dignitaries need careful planning: arrival times, seating, speaking order and briefings. Agree this early with their offices.\n\n## Think beyond the day\nDecide how sessions will be documented and how outcomes will be shared. A good report extends the life of the conference and shows partners what it achieved.\n\nIf you are planning a conference and would like support with any part of it, [book a call with us](/contact).",
    },
  },
];

export const EXPERIENCE_DETAILS: Record<string, Data> = {
  "generation-mental-health-conference": {
    story:
      "The Generation Mental Health Conference brought young people, practitioners and organisations together around one question: how can young people lead innovation in mental health? Under the theme “Bridging Voices, Building Futures”, the programme gave young voices the main stage alongside experts and institutions.\n\nWe led the conference from concept to delivery: chairing the event, shaping the programme, engaging speakers and partner organisations, and recruiting and managing the volunteer team. The result was a truly international gathering, with more than 300 participants from over 25 countries and more than 10 international organisations involved.",
  },
  "africa-childcare-forum-2026": {
    story:
      "The Africa Childcare Forum 2026 brought policymakers, practitioners, funders and advocates to Mombasa from 13 to 15 October 2026 to discuss the future of childcare across the continent.\n\nWe planned and ran the forum's social media and live communications: building the campaign before the event, coordinating content with the organisers and speakers, and covering sessions live so that audiences far beyond Mombasa could follow the conversation as it happened.",
  },
  "tedx-riara-university": {
    story:
      "TEDxRiaraUniversity was an independently organised TEDx event at Riara University in Nairobi, bringing students, speakers and guests together for an afternoon of ideas worth spreading.\n\nOur founder, Jack Sedah Jr., organised the event in collaboration with Riara University, leading the concept, speaker coordination, programme planning and the digital systems behind registration and communications. The event welcomed 105 attendees.",
  },
  "gor-mahia-book-launch": {
    story:
      "The Gor Mahia Book Launch was a cultural evening celebrating a new book that brought together more than 200 guests.\n\nWe managed the event, looking after the guest experience, the run of show and coordination with the venue, so that the evening ran smoothly and the focus stayed on the book and the people celebrating it.",
  },
};

/** FAQs added after the first import; they reach sites that already imported FAQs once. */
export const LATE_FAQ_SEEDS = [
  {
    slug: "book-a-moderator-or-speaker",
    title: "Can we book one of your team to moderate, host or speak at our event?",
    addedLater: true,
    data: {
      topic: "Working with us",
      answer: "Yes. Jack, Marvin and Loraine moderate panels, host programmes as MC, give talks and join panels as speakers. Tell us about the event, the session and the date through our project form or by booking a call, and we will confirm availability and what preparation is involved.",
    },
  },
];
