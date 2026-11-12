import PageFrame from "../page-frame";
import ExperienceList, { type ExperienceCard } from "../experience-list";
import { getCollection, mediaUrl, pageMetadata, str } from "../cms-data";
import SpeakingSection from "../speaking-section";

export function generateMetadata() {
  return pageMetadata("experiences", { title: "Experiences & Work | The Gathering & Co.", description: "Conferences, forums, launches and campus events delivered by The Gathering & Co. in Nairobi and across Kenya." });
}

export default async function ExperiencesPage() {
  const [experiences, appearances, team] = await Promise.all([getCollection("experiences"), getCollection("appearances"), getCollection("team")]);
  const items: ExperienceCard[] = experiences.items.map((item) => {
    const cover = typeof item.data.coverImage === "string" ? experiences.media[item.data.coverImage] : undefined;
    return {
      slug: item.slug,
      title: item.title,
      category: str(item.data.category),
      place: str(item.data.place) || undefined,
      date: str(item.data.date) || undefined,
      role: str(item.data.role),
      attribution: str(item.data.attribution) || "The Gathering & Co.",
      description: str(item.data.description),
      imageUrl: mediaUrl(experiences.media, item.data.coverImage),
      imageAlt: cover?.alt,
      focal: cover ? `${cover.focalX ?? 50}% ${cover.focalY ?? 50}%` : undefined,
    };
  });
  return <PageFrame pageKey="experiences" section="Experiences & Work" title={<>Good ideas deserve<br />to be <em>brought to life.</em></>} description="Conferences, forums, launches and campus events we have hosted, delivered and supported, and the stages our team has spoken on.">
    <section className="experience-intro"><p className="route-large-copy">From international conferences to cultural launches, every gathering began with a clear reason to bring people together.</p><div><span className="eyebrow">In numbers</span><p>600+ attendees, 70+ volunteers, 25+ countries and 10+ international organisations across the gatherings below.</p></div></section>
    <ExperienceList items={items} />
    <SpeakingSection appearances={appearances} team={team} />
  </PageFrame>;
}
