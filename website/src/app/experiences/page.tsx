import PageFrame from "../page-frame";
import ExperienceList, { type ExperienceCard } from "../experience-list";
import { getCollection, mediaUrl, pageMetadata, str } from "../cms-data";
import SpeakingSection from "../speaking-section";
import { ClientsWall } from "../partners-carousel";
import { getSections, paragraphs, section } from "../site-sections";
import { Md } from "../cms-render";

export function generateMetadata() {
  return pageMetadata("experiences", { title: "Experiences & Work | The Gathering & Co.", description: "Conferences, forums, launches and campus events delivered by The Gathering & Co. in Nairobi and across Kenya." });
}

export default async function ExperiencesPage() {
  const [experiences, appearances, team, sections] = await Promise.all([getCollection("experiences"), getCollection("appearances"), getCollection("team"), getSections()]);
  const intro = section(sections, "experiences-intro");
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
    {!intro.hidden && <section className="experience-intro"><p className="route-large-copy"><Md text={intro.intro} /></p><div><span className="eyebrow"><Md text={intro.eyebrow} /></span>{paragraphs(intro.body).map((text) => <p key={text}><Md text={text} /></p>)}</div></section>}
    <ExperienceList items={items} />
    <ClientsWall />
    <SpeakingSection appearances={appearances} team={team} copy={section(sections, "on-stage")} booking={section(sections, "on-stage-booking")} />
  </PageFrame>;
}
