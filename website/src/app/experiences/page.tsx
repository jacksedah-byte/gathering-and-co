import PageFrame from "../page-frame";
import ExperienceList, { type ExperienceCard } from "../experience-list";
import { getCollection, mediaUrl, pageMetadata, str } from "../cms-data";

export function generateMetadata() {
  return pageMetadata("experiences", { title: "Experiences & Work | The Gathering & Co.", description: "Selected, attributed experience across conferences, institutional convenings, youth events and cultural gatherings." });
}

export default async function ExperiencesPage() {
  const experiences = await getCollection("experiences");
  const items: ExperienceCard[] = experiences.items.map((item) => {
    const cover = typeof item.data.coverImage === "string" ? experiences.media[item.data.coverImage] : undefined;
    return {
      slug: item.slug,
      title: item.title,
      category: str(item.data.category),
      place: str(item.data.place) || undefined,
      date: str(item.data.date) || undefined,
      role: str(item.data.role),
      attribution: str(item.data.attribution) || "Founder experience",
      description: str(item.data.description),
      imageUrl: mediaUrl(experiences.media, item.data.coverImage),
      imageAlt: cover?.alt,
      focal: cover ? `${cover.focalX ?? 50}% ${cover.focalY ?? 50}%` : undefined,
    };
  });
  return <PageFrame pageKey="experiences" section="Experiences & Work" title={<>Good ideas deserve<br />to be <em>brought to life.</em></>} description="Selected experience, carefully attributed. Each record describes the founder&apos;s previous individual role, not a company contract.">
    <section className="experience-intro"><p className="route-large-copy">Experience is useful when it is specific, honest and clear about who did the work.</p><div><span className="eyebrow">Portfolio note</span><p>The experiences below are selected from Jack&apos;s individual event work. The Gathering & Co. has not been represented as the commissioning or delivery organisation.</p></div></section>
    <ExperienceList items={items} />
  </PageFrame>;
}
