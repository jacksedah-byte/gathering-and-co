import Link from "next/link";
import PageFrame from "../page-frame";

export const metadata = { title: "Our Team | The Gathering & Co.", description: "Meet the people leading The Gathering & Co. and the wider network of collaborators who help make each experience possible." };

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

export default function OurTeamPage() {
  return <PageFrame pageKey="our-team" section="Our Team" variant="terracotta" title={<>Good gatherings<br />take <em>good people.</em></>} description="Meet the people leading The Gathering & Co. and the wider network of collaborators who help make each experience possible.">
    <section className="team-intro"><p className="route-large-copy">One company. Different expertise. Shared responsibility.</p><p>Our core leadership is supported by project-specific teams and specialist collaborators. Each team is assembled according to the scale, format and requirements of its engagement.</p></section>
    <section className="leadership-list"><p className="eyebrow">Confirmed leadership</p><article className="leader-profile" data-motion="settle"><div className="leader-monogram" aria-hidden="true">JS</div><div><h2>Jack Sedah Jr.</h2><p className="leader-title">Founder & Chief Executive Officer</p><p>Jack leads the vision, strategy and overall direction of The Gathering & Co. His responsibilities include company development, business relationships, partnerships, original platforms and executive project oversight.</p><p className="profile-pending">Portrait and additional biography details to be added when approved.</p></div></article><article className="leader-profile" data-motion="settle"><div className="leader-monogram leader-monogram-alt" aria-hidden="true">MO</div><div><h2>Marvin Dennis Omondi Oyoo</h2><p className="leader-title">Director of Operations & Event Production</p><p>Marvin leads operational planning, production logistics, coordination and event delivery.</p><p className="profile-pending">Personal background and portrait to be added when supplied and approved. No biography details are inferred.</p></div></article></section>
    <section className="principle-section"><div className="route-section-heading"><p className="eyebrow">How the company organises its work</p><h2>Functional areas,<br />shared <em>responsibility.</em></h2></div><div className="principle-list">{functions.map(([number, title, copy]) => <article className="principle-row" key={number}><span>{number}</span><h3>{title}</h3><p>{copy}</p></article>)}</div><p className="team-disclaimer">These are organisational functions, not seven staffed departments or additional confirmed employees.</p></section>
    <section className="collaborator-section"><div><p className="eyebrow">Project-specific collaborators</p><h2>The right people<br />for the right <em>gathering.</em></h2><p>Specialists may be engaged on a project basis. The list describes potential expertise, not permanent employees.</p></div><ul>{collaborators.map((item) => <li key={item}>{item}</li>)}</ul></section>
    <section className="route-banner"><p className="eyebrow">Future opportunities</p><h2>Interested in working<br />with <em>us?</em></h2><p>Share your area of expertise and how you would like to collaborate.</p><Link className="button button-light" href="/work-with-us">Work with us <span aria-hidden="true">↗</span></Link></section>
  </PageFrame>;
}
