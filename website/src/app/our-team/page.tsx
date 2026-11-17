import PageFrame from "../page-frame";
import { getCollection, pageMetadata, str, type ContentBundle, type PublicEntry } from "../cms-data";
import { safeLink, TEAM_GROUPS } from "../../../convex/collections";
import TeamTabs from "../team-tabs";
import { SocialIcon } from "../social-icons";
import { CmsImage, initials, Md } from "../cms-render";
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

function Socials({ person }: { person: PublicEntry }) {
  const links = linksFor(person);
  if (!links.length) return null;
  return <ul className="team-socials" aria-label={`${person.title} online`}>{links.map((link) => <li key={link.href}><a href={link.href} target={link.href.startsWith("https://") ? "_blank" : undefined} rel="noopener noreferrer" aria-label={`${link.platform}: ${person.title}`} title={link.platform}><SocialIcon platform={link.platform} /></a></li>)}</ul>;
}

function Profile({ person, bundle, index }: { person: PublicEntry; bundle: ContentBundle; index: number }) {
  return <article className="leader-profile" data-motion="settle">
    {person.data.photo ? <div className="leader-photo"><CmsImage media={bundle.media} reference={person.data.photo} alt={`Portrait of ${person.title}`} /></div> : <div className={`leader-monogram${index % 2 ? " leader-monogram-alt" : ""}`} aria-hidden="true">{initials(person.title)}</div>}
    <div>
      <h2><Md text={person.title} /></h2>
      <p className="leader-title">{str(person.data.role)}</p>
      {(str(person.data.bio) || str(person.data.shortBio)).split(/\n\s*\n/).map((paragraph, index) => <p key={index}><Md text={paragraph} /></p>)}
      {str(person.data.note) && <p className="profile-pending">{str(person.data.note)}</p>}
      <Socials person={person} />
    </div>
  </article>;
}

/** Compact card for groups that can be large (consultants, volunteers). The biography opens as a dropdown. */
function MemberCard({ person, bundle }: { person: PublicEntry; bundle: ContentBundle }) {
  const about = (str(person.data.bio) || str(person.data.shortBio)).split(/\n\s*\n/).filter(Boolean);
  const first = person.title.split(/\s+/)[0];
  return <article className="member-card">
    <div className="member-head">
      {person.data.photo ? <div className="member-photo"><CmsImage media={bundle.media} reference={person.data.photo} alt={`Portrait of ${person.title}`} /></div> : <div className="member-photo member-initials" aria-hidden="true">{initials(person.title)}</div>}
      <div><h3><Md text={person.title} /></h3>{str(person.data.role) && <p className="member-role">{str(person.data.role)}</p>}</div>
    </div>
    {about.length > 0 && <details className="member-about"><summary>About {first}</summary><div>{about.map((paragraph, index) => <p key={index}><Md text={paragraph} /></p>)}{str(person.data.note) && <p className="profile-pending">{str(person.data.note)}</p>}</div></details>}
    <Socials person={person} />
  </article>;
}

export default async function OurTeamPage() {
  const [team, sections] = await Promise.all([getCollection("team"), getSections()]);
  const intro = section(sections, "team-intro");
  const areas = section(sections, "team-areas");
  const collaborators = section(sections, "team-collaborators");
  const groupOf = (person: PublicEntry) => str(person.data.group) || "Leadership";
  const tabs = TEAM_GROUPS.map((group) => ({ key: group.key, id: group.tab.toLowerCase().replace(/[^a-z]+/g, "-"), label: group.tab, count: team.items.filter((person) => groupOf(person) === group.key).length })).filter((tab) => tab.count > 0);
  const panels: Record<string, React.ReactNode> = {};
  for (const group of TEAM_GROUPS) {
    const people = team.items.filter((person) => groupOf(person) === group.key);
    panels[group.key] = group.key === "Consultants" || group.key === "Volunteers"
      ? <div className="member-grid">{people.map((person) => <MemberCard key={person.id} person={person} bundle={team} />)}</div>
      : <div className="leadership-list">{people.map((person, index) => <Profile key={person.id} person={person} bundle={team} index={index} />)}</div>;
  }
  return <PageFrame pageKey="our-team" section="Our Team" variant="terracotta" title={<>Good gatherings<br />take <em>good people.</em></>} description="Meet the people leading The Gathering & Co. and the wider network of collaborators who help make each experience possible.">
    {!intro.hidden && <section className="team-intro"><p className="route-large-copy"><Md text={intro.intro} /></p>{paragraphs(intro.body).map((text) => <p key={text}><Md text={text} /></p>)}</section>}
    {tabs.length > 0 && <section className="team-section" aria-label="Our people"><TeamTabs tabs={tabs} panels={panels} /></section>}
    {!areas.hidden && <section className="principle-section"><div className="route-section-heading"><p className="eyebrow"><Md text={areas.eyebrow} /></p><h2><SectionHeading s={areas} /></h2></div><div className="principle-list">{areas.items.map((item, index) => <article className="principle-row" key={item.title}><span>{item.label ?? String(index + 1).padStart(2, "0")}</span><h3><Md text={item.title} /></h3><p><Md text={item.text} /></p></article>)}</div></section>}
    {!collaborators.hidden && <section className="collaborator-section"><div><p className="eyebrow"><Md text={collaborators.eyebrow} /></p><h2><SectionHeading s={collaborators} /></h2>{collaborators.intro && <p><Md text={collaborators.intro} /></p>}</div><ul>{collaborators.items.map((item) => <li key={item.title}><Md text={item.title} /></li>)}</ul></section>}
    <SectionBanner s={{ hidden: false, eyebrow: "Open roles", heading: "Interested in working", headingAccent: "with us?", headingSize: "", intro: "See the roles open now and read the full descriptions.", body: "", items: [], buttonLabel: "Work with us", buttonUrl: "/work-with-us" }} />
  </PageFrame>;
}
