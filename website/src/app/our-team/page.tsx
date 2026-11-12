import PageFrame from "../page-frame";
import { getCollection, pageMetadata, str, type ContentBundle, type PublicEntry } from "../cms-data";
import { CmsImage, initials } from "../cms-render";
import { SectionBanner } from "../content-blocks";
import { getSections, paragraphs, section, SectionHeading } from "../site-sections";

export function generateMetadata() {
  return pageMetadata("our-team", { title: "Our Team | The Gathering & Co.", description: "Meet the people leading The Gathering & Co. and the wider network of collaborators who help make each experience possible." });
}

const GROUPS = [
  { key: "Leadership", label: "Leadership" },
  { key: "Core team", label: "Core team" },
  { key: "Advisors", label: "Advisors" },
];

function Profile({ person, bundle, index }: { person: PublicEntry; bundle: ContentBundle; index: number }) {
  const linkedin = str(person.data.linkedin);
  const email = str(person.data.email);
  return <article className="leader-profile" data-motion="settle">
    {person.data.photo ? <div className="leader-photo"><CmsImage media={bundle.media} reference={person.data.photo} alt={`Portrait of ${person.title}`} /></div> : <div className={`leader-monogram${index % 2 ? " leader-monogram-alt" : ""}`} aria-hidden="true">{initials(person.title)}</div>}
    <div>
      <h2>{person.title}</h2>
      <p className="leader-title">{str(person.data.role)}</p>
      {(str(person.data.bio) || str(person.data.shortBio)).split(/\n\s*\n/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
      {str(person.data.note) && <p className="profile-pending">{str(person.data.note)}</p>}
      {(linkedin || email) && <p className="leader-links">{linkedin && <a href={linkedin} rel="noopener noreferrer" target="_blank">LinkedIn <span aria-hidden="true">↗</span></a>}{email && <a href={`mailto:${email}`}>{email}</a>}</p>}
    </div>
  </article>;
}

export default async function OurTeamPage() {
  const [team, sections] = await Promise.all([getCollection("team"), getSections()]);
  const intro = section(sections, "team-intro");
  const areas = section(sections, "team-areas");
  const collaborators = section(sections, "team-collaborators");
  return <PageFrame pageKey="our-team" section="Our Team" variant="terracotta" title={<>Good gatherings<br />take <em>good people.</em></>} description="Meet the people leading The Gathering & Co. and the wider network of collaborators who help make each experience possible.">
    {!intro.hidden && <section className="team-intro"><p className="route-large-copy">{intro.intro}</p>{paragraphs(intro.body).map((text) => <p key={text}>{text}</p>)}</section>}
    {GROUPS.map((group) => {
      const people = team.items.filter((person) => (str(person.data.group) || "Leadership") === group.key);
      return people.length ? <section className="leadership-list" key={group.key}><p className="eyebrow">{group.label}</p>{people.map((person, index) => <Profile key={person.id} person={person} bundle={team} index={index} />)}</section> : null;
    })}
    {!areas.hidden && <section className="principle-section"><div className="route-section-heading"><p className="eyebrow">{areas.eyebrow}</p><h2><SectionHeading s={areas} /></h2></div><div className="principle-list">{areas.items.map((item, index) => <article className="principle-row" key={item.title}><span>{item.label ?? String(index + 1).padStart(2, "0")}</span><h3>{item.title}</h3><p>{item.text}</p></article>)}</div></section>}
    {!collaborators.hidden && <section className="collaborator-section"><div><p className="eyebrow">{collaborators.eyebrow}</p><h2><SectionHeading s={collaborators} /></h2>{collaborators.intro && <p>{collaborators.intro}</p>}</div><ul>{collaborators.items.map((item) => <li key={item.title}>{item.title}</li>)}</ul></section>}
    <SectionBanner s={{ hidden: false, eyebrow: "Open roles", heading: "Interested in working", headingAccent: "with us?", intro: "See the roles open now and read the full descriptions.", body: "", items: [], buttonLabel: "Work with us", buttonUrl: "/work-with-us" }} />
  </PageFrame>;
}
