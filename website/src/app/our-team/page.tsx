import PageFrame from "../page-frame";
import { getCollection, pageMetadata, str, type ContentBundle, type PublicEntry } from "../cms-data";
import { safeLink, TEAM_GROUPS } from "../../../convex/collections";
import TeamTabs from "../team-tabs";
import TeamPeople, { type TeamPerson } from "../team-people";
import { initials, Md, RichText } from "../cms-render";
import NextLink from "next/link";
import { mediaUrl } from "../cms-data";
import { SectionBanner } from "../content-blocks";
import { getSections, paragraphs, section, SectionHeading } from "../site-sections";

export function generateMetadata() {
  return pageMetadata("our-team", { title: "Our Team | The Gathering & Co.", description: "Meet the people leading The Gathering & Co. and the wider network of collaborators who help make each experience possible." });
}

type Link = { platform: string; href: string };

/** Every link a person has: LinkedIn, their other networks, then email. Unsafe links are dropped. */
function linksFor(person: PublicEntry): Link[] {
  const out: Link[] = [];
  const add = (platform: string, value: unknown) => {
    const href = safeLink(value);
    if (href && !out.some((link) => link.href === href)) out.push({ platform, href });
  };
  add("LinkedIn", person.data.linkedin);
  if (Array.isArray(person.data.socials)) for (const row of person.data.socials as Record<string, unknown>[]) add(str(row.platform) || "Other", row.url);
  const email = str(person.data.email);
  if (email) add("Email", `mailto:${email}`);
  return out;
}

/** What the client-side cards need for one person: name, role, portrait, biography and links. */
function toPerson(person: PublicEntry, bundle: ContentBundle): TeamPerson {
  const ref = person.data.photo;
  const info = typeof ref === "string" ? (ref.startsWith("convex-media:") ? bundle.media[ref] : /^https:\/\//.test(ref) ? { url: ref } : undefined) : undefined;
  return {
    id: person.id,
    name: person.title,
    role: str(person.data.role),
    photo: info?.url ? { url: info.url, alt: `Portrait of ${person.title}`, focal: `${(info as { focalX?: number }).focalX ?? 50}% ${(info as { focalY?: number }).focalY ?? 50}%` } : undefined,
    initials: initials(person.title),
    bio: (str(person.data.bio) || str(person.data.shortBio)).split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean),
    note: str(person.data.note),
    links: linksFor(person),
  };
}

export default async function OurTeamPage() {
  const [team, sections] = await Promise.all([getCollection("team"), getSections()]);
  const intro = section(sections, "team-intro");
  const areas = section(sections, "team-areas");
  const collaborators = section(sections, "team-collaborators");
  const story = section(sections, "founder-story");
  const founder = team.items.find((person) => /founder/i.test(str(person.data.role))) ?? team.items[0];
  const founderPhoto = founder ? mediaUrl(team.media, founder.data.photo) : undefined;
  const groupOf = (person: PublicEntry) => str(person.data.group) || "Leadership";
  const tabs = TEAM_GROUPS.map((group) => ({ key: group.key, id: group.tab.toLowerCase().replace(/[^a-z]+/g, "-"), label: group.tab, count: team.items.filter((person) => groupOf(person) === group.key).length })).filter((tab) => tab.count > 0);
  const panels: Record<string, React.ReactNode> = {};
  for (const group of TEAM_GROUPS) {
    const people = team.items.filter((person) => groupOf(person) === group.key);
    panels[group.key] = <TeamPeople group={group.tab} people={people.map((person) => toPerson(person, team))} />;
  }
  return <PageFrame pageKey="our-team" section="Our Team" variant="terracotta" title={<>Good gatherings<br />take <em>good people.</em></>} description="Meet the people leading The Gathering & Co. and the wider network of collaborators who help make each experience possible.">
    {!intro.hidden && <section className="team-intro"><p className="route-large-copy"><Md text={intro.intro} /></p>{paragraphs(intro.body).map((text) => <p key={text}><Md text={text} /></p>)}</section>}
    {!story.hidden && (story.heading || story.body) && <section className="founder-story has-watermark" aria-labelledby="founder-story-title">
      <figure className="founder-story-photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {founderPhoto ? <img src={founderPhoto} alt={founder ? `Portrait of ${founder.title}` : ""} loading="lazy" /> : <span className="founder-initials" aria-hidden="true">{founder ? initials(founder.title) : ""}</span>}
        {founder && <figcaption><b><Md text={founder.title} /></b><Md text={str(founder.data.role)} /></figcaption>}
      </figure>
      <div>
        <p className="eyebrow"><Md text={story.eyebrow} /></p>
        <h2 id="founder-story-title"><SectionHeading s={story} /></h2>
        <RichText text={story.body} className="founder-story-body" />
        {story.intro && <p className="founder-signature"><Md text={story.intro} /></p>}
        {story.buttonLabel && story.buttonUrl && <NextLink className="reference-pill" href={story.buttonUrl}><Md text={story.buttonLabel} /></NextLink>}
      </div>
    </section>}
    {tabs.length > 0 && <section className="team-section" aria-label="Our people"><TeamTabs tabs={tabs} panels={panels} /></section>}
    {!areas.hidden && <section className="principle-section"><div className="route-section-heading"><p className="eyebrow"><Md text={areas.eyebrow} /></p><h2><SectionHeading s={areas} /></h2></div><div className="principle-list">{areas.items.map((item, index) => <article className="principle-row" key={item.title}><span>{item.label ?? String(index + 1).padStart(2, "0")}</span><h3><Md text={item.title} /></h3><p><Md text={item.text} /></p></article>)}</div></section>}
    {!collaborators.hidden && <section className="collaborator-section"><div><p className="eyebrow"><Md text={collaborators.eyebrow} /></p><h2><SectionHeading s={collaborators} /></h2>{collaborators.intro && <p><Md text={collaborators.intro} /></p>}</div><ul>{collaborators.items.map((item) => <li key={item.title}><Md text={item.title} /></li>)}</ul></section>}
    <SectionBanner s={{ hidden: false, eyebrow: "Open roles", heading: "Interested in working", headingAccent: "with us?", headingSize: "", intro: "See the roles open now and read the full descriptions.", body: "", items: [], buttonLabel: "Work with us", buttonUrl: "/work-with-us" }} />
  </PageFrame>;
}
