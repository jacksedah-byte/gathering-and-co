import Link from "next/link";
import PageFrame from "../page-frame";
import { getCollection, pageMetadata, str, type ContentBundle, type PublicEntry } from "../cms-data";
import { CmsImage, initials } from "../cms-render";

export function generateMetadata() {
  return pageMetadata("our-team", { title: "Our Team | The Gathering & Co.", description: "Meet the people leading The Gathering & Co. and the wider network of collaborators who help make each experience possible." });
}

const GROUPS = [
  { key: "Leadership", label: "Confirmed leadership" },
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
      <p>{str(person.data.shortBio)}</p>
      {str(person.data.note) && <p className="profile-pending">{str(person.data.note)}</p>}
      {(linkedin || email) && <p className="leader-links">{linkedin && <a href={linkedin} rel="noopener noreferrer" target="_blank">LinkedIn <span aria-hidden="true">↗</span></a>}{email && <a href={`mailto:${email}`}>{email}</a>}</p>}
    </div>
  </article>;
}

const functions = [
  ["01", "Leadership & Strategy", "Company direction, strategy, growth and executive oversight."],
  ["02", "Programmes & Experiences", "Event concepts, programme development, speaker coordination and experience design."],
  ["03", "Operations & Production", "Planning, operational coordination, production requirements and delivery."],
  ["04", "Partnerships & Business Development", "Client relationships, institutional engagement, partnerships and sponsorship development."],
  ["05", "Communications & Brand", "Positioning, marketing, digital communications, campaigns and content."],
  ["06", "Community & Guest Experience", "Audience engagement, guest relations, volunteer coordination and participant experience."],
  ["07", "Finance & Administration", "Financial planning, budgeting, administration and organisational support."],
];
const collaborators = ["Event coordinators and project managers", "Photographers and videographers", "Designers and creative directors", "Writers and editors", "Stage managers and technical production crews", "Moderators, facilitators and hospitality professionals", "Project volunteers"];

export default async function OurTeamPage() {
  const team = await getCollection("team");
  return <PageFrame pageKey="our-team" section="Our Team" variant="terracotta" title={<>Good gatherings<br />take <em>good people.</em></>} description="Meet the people leading The Gathering & Co. and the wider network of collaborators who help make each experience possible.">
    <section className="team-intro"><p className="route-large-copy">One company. Different expertise. Shared responsibility.</p><p>Our core leadership is supported by project-specific teams and specialist collaborators. Each team is assembled according to the scale, format and requirements of its engagement.</p></section>
    {GROUPS.map((group) => {
      const people = team.items.filter((person) => (str(person.data.group) || "Leadership") === group.key);
      return people.length ? <section className="leadership-list" key={group.key}><p className="eyebrow">{group.label}</p>{people.map((person, index) => <Profile key={person.id} person={person} bundle={team} index={index} />)}</section> : null;
    })}
    <section className="principle-section"><div className="route-section-heading"><p className="eyebrow">How the company organises its work</p><h2>Functional areas,<br />shared <em>responsibility.</em></h2></div><div className="principle-list">{functions.map(([number, title, copy]) => <article className="principle-row" key={number}><span>{number}</span><h3>{title}</h3><p>{copy}</p></article>)}</div><p className="team-disclaimer">These are organisational functions, not seven staffed departments or additional confirmed employees.</p></section>
    <section className="collaborator-section"><div><p className="eyebrow">Project-specific collaborators</p><h2>The right people<br />for the right <em>gathering.</em></h2><p>Specialists may be engaged on a project basis. The list describes potential expertise, not permanent employees.</p></div><ul>{collaborators.map((item) => <li key={item}>{item}</li>)}</ul></section>
    <section className="route-banner"><p className="eyebrow">Future opportunities</p><h2>Interested in working<br />with <em>us?</em></h2><p>Share your area of expertise and how you would like to collaborate.</p><Link className="button button-light" href="/work-with-us">Work with us <span aria-hidden="true">↗</span></Link></section>
  </PageFrame>;
}
