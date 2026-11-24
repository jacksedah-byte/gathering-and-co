import HomeExperience, { type HomeBlock, type HomeData } from "./home-experience";
import { getCollection, getPageBundle, mediaUrl, pageMetadata, str, strings } from "./cms-data";
import { CmsSeedProvider } from "./cms-seed";
import { eventDateParts, formatEventWhen, initials } from "./cms-render";
import { cachedNow } from "./cms-data";
import { eventState } from "./entry-views";
import { getSections, section, type Section } from "./site-sections";

export function generateMetadata() {
  return pageMetadata("home", { title: "The Gathering & Co. | Good things happen when people come together", description: "We create and deliver meaningful gatherings, experiences and convenings that bring people, ideas and opportunities into the same room." });
}

/** Photographs used until a service or project has its own image in the CMS. */
const SERVICE_PHOTOS: Record<string, string> = {
  "event-strategy": "https://images.unsplash.com/photo-1787767296743-b59cbed3809d?auto=format&fit=crop&w=960&q=80",
  "conferences-and-convenings": "https://images.unsplash.com/photo-1638957835514-224c57ffe617?auto=format&fit=crop&w=960&q=80",
  "event-management-and-production": "https://images.unsplash.com/photo-1719492172750-4ca0809345b8?auto=format&fit=crop&w=960&q=80",
  "brand-experiences": "https://images.unsplash.com/photo-1627662166825-a860471632e4?auto=format&fit=crop&w=960&q=80",
  "partnerships-and-community": "https://images.unsplash.com/photo-1786772444593-63542e7d0618?auto=format&fit=crop&w=960&q=80",
  "event-communications": "https://images.unsplash.com/photo-1638957835514-224c57ffe617?auto=format&fit=crop&w=960&q=80",
  "moderation-and-speaking": "https://images.unsplash.com/photo-1638957835514-224c57ffe617?auto=format&fit=crop&w=960&q=80",
};
const PROJECT_PHOTOS: Record<string, [string, string]> = {
  "generation-mental-health-conference": ["https://images.unsplash.com/photo-1638957835514-224c57ffe617?auto=format&fit=crop&w=1500&q=85", "An audience in a bright event hall"],
  "africa-childcare-forum-2026": ["https://images.unsplash.com/photo-1787767296743-b59cbed3809d?auto=format&fit=crop&w=1500&q=85", "People speaking together at a forum"],
  "tedx-riara-university": ["https://images.unsplash.com/photo-1638957835514-224c57ffe617?auto=format&fit=crop&w=1500&q=85", "An audience listening to a talk"],
  "gor-mahia-book-launch": ["https://images.unsplash.com/photo-1786772444593-63542e7d0618?auto=format&fit=crop&w=1500&q=85", "Guests at a book launch"],
};
const FALLBACK_PHOTO = "https://images.unsplash.com/photo-1638957835514-224c57ffe617?auto=format&fit=crop&w=1500&q=85";

function block(s: Section): HomeBlock {
  return { ...s, items: s.items.map(({ label, title, text }) => ({ label, title, text })) };
}

/** The first sentence, without stopping at titles and initials such as "Jr.", "Dr." or "J." */
function firstSentence(text: string) {
  const match = text.match(/^.*?(?<!\b(?:Dr|Mr|Mrs|Ms|Prof|St|Hon|Rev|Eng|[A-Z]))[.!?](?=\s+["“‘(]?[A-Z]|\s*$)/);
  return (match ? match[0] : text).trim();
}

export default async function HomePage() {
  const [services, experiences, team, platforms, faqs, sections, events] = await Promise.all([
    getCollection("services"), getCollection("experiences"), getCollection("team"), getCollection("platforms"), getCollection("faqs"), getSections(), getCollection("events"),
  ]);
  const home = await getPageBundle("home");
  const now = await cachedNow();
  const upcoming = events.items
    .filter((event) => eventState(event.data, now) === "Upcoming")
    .sort((a, b) => Number(a.data.startsAt ?? 0) - Number(b.data.startsAt ?? 0))
    .slice(0, 3)
    .map((event) => {
      const parts = eventDateParts(event.data.startsAt);
      return {
        slug: event.slug,
        title: event.title,
        day: String(parts.day ?? ""),
        month: [parts.month, parts.year].filter(Boolean).join(" "),
        when: formatEventWhen(event.data.startsAt, event.data.endsAt),
        where: [str(event.data.venue), str(event.data.city)].filter(Boolean).join(", ") || str(event.data.format),
        register: str(event.data.registration) !== "None",
      };
    });
  const featuredFaqs = faqs.items.filter((item) => item.data.showOnHomepage === true);
  const data: HomeData = {
    services: services.items.map((item) => ({
      title: item.title,
      short: str(item.data.promise),
      description: str(item.data.lead),
      capabilities: strings(item.data.scope).slice(0, 5),
      href: `/what-we-do/${item.slug}`,
      photo: mediaUrl(services.media, item.data.image) ?? SERVICE_PHOTOS[item.slug] ?? FALLBACK_PHOTO,
    })),
    projects: experiences.items.map((item) => {
      const outcomes = strings(item.data.verifiedOutcomes).slice(0, 3);
      const detail = outcomes.length ? outcomes.join(" · ") : [str(item.data.place), str(item.data.date)].filter(Boolean).join(" · ");
      const cover = typeof item.data.coverImage === "string" ? experiences.media[item.data.coverImage] : undefined;
      return {
        slug: item.slug,
        title: item.title,
        role: str(item.data.role),
        detail,
        category: str(item.data.attribution) || "The Gathering & Co.",
        image: mediaUrl(experiences.media, item.data.coverImage) ?? PROJECT_PHOTOS[item.slug]?.[0] ?? FALLBACK_PHOTO,
        alt: cover?.alt || PROJECT_PHOTOS[item.slug]?.[1] || `Photograph from ${item.title}`,
      };
    }),
    leaders: team.items.filter((person) => (str(person.data.group) || "Leadership") === "Leadership").map((person) => ({
      initials: initials(person.title),
      name: person.title,
      role: str(person.data.role),
      copy: firstSentence(str(person.data.shortBio)),
      photo: mediaUrl(team.media, person.data.photo),
    })),
    platforms: platforms.items.map((item) => ({ name: item.title, state: str(item.data.state), href: `/platforms/${item.slug}` })),
    faqs: (featuredFaqs.length ? featuredFaqs : faqs.items).slice(0, 6).map((item) => [item.title, str(item.data.answer)] as [string, string]),
    principles: section(sections, "principles").items,
    purpose: block(section(sections, "home-purpose")),
    approach: block(section(sections, "home-approach")),
    cta: block(section(sections, "home-cta")),
    heads: {
      promise: block(section(sections, "home-promise")),
      services: block(section(sections, "home-services")),
      work: block(section(sections, "home-work")),
      people: block(section(sections, "home-people")),
      platforms: block(section(sections, "home-platforms")),
      insights: block(section(sections, "home-insights")),
      faqs: block(section(sections, "home-faqs")),
    },
    upcoming,
  };
  return <CmsSeedProvider seed={{ pages: { home: home.page }, media: home.media }}><HomeExperience data={data} /></CmsSeedProvider>;
}
