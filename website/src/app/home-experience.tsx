"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteFooter, SiteHeader } from "./site-chrome";
import ScrollScenes from "./scroll-scenes";
import { useCmsPage } from "./use-cms-page";
import CmsPageBuilder from "./cms-page-builder";
import PartnersCarousel from "./partners-carousel";
import { safeCmsHref } from "./cms-content";
import { useCmsMediaUrl } from "./cms-media";
import { BookCallLink } from "./contact-links";
import BrandWatermark from "./brand-watermark";

const services = [
  { title: "Event Strategy & Concept Development", short: "Find the purpose. Shape the idea.", description: "Turn an objective or early idea into a clear concept, format and audience journey.", capabilities: ["Concept development", "Event positioning and objectives", "Audience and format planning", "Programme architecture", "Creative direction"], href: "/what-we-do/event-strategy", photo: "https://images.unsplash.com/photo-1787767296743-b59cbed3809d?auto=format&fit=crop&w=960&q=80" },
  { title: "Conferences & Convenings", short: "Bring the right people together.", description: "Develop and coordinate gatherings around important subjects, shared priorities and collaboration.", capabilities: ["Conferences and summits", "Policy dialogues", "Stakeholder consultations", "Roundtables", "Workshops and forums"], href: "/what-we-do/conferences-and-convenings", photo: "https://images.unsplash.com/photo-1638957835514-224c57ffe617?auto=format&fit=crop&w=960&q=80" },
  { title: "Event Management & Production", short: "Make the moving parts work.", description: "Coordinate planning, people, supplier relationships and operational requirements for delivery.", capabilities: ["Project planning", "Venue and supplier coordination", "Speaker and guest coordination", "Production schedules", "Event-day operations"], href: "/what-we-do/event-management-and-production", photo: "https://images.unsplash.com/photo-1719492172750-4ca0809345b8?auto=format&fit=crop&w=960&q=80" },
  { title: "Brand Experiences & Activations", short: "Create a connection that stays.", description: "Create purposeful ways for organisations and brands to connect with people in the real world.", capabilities: ["Product launches", "Brand activations", "Corporate experiences", "Creative showcases", "Public engagement"], href: "/what-we-do/brand-experiences", photo: "https://images.unsplash.com/photo-1627662166825-a860471632e4?auto=format&fit=crop&w=960&q=80" },
  { title: "Partnerships & Community Engagement", short: "Build the relationships around it.", description: "Develop relationships and shared opportunities that strengthen gatherings and communities.", capabilities: ["Partnership strategy", "Sponsorship development", "Institutional engagement", "Community engagement", "Partner coordination"], href: "/what-we-do/partnerships-and-community", photo: "https://images.unsplash.com/photo-1786772444593-63542e7d0618?auto=format&fit=crop&w=960&q=80" },
  { title: "Event Communications & Content", short: "Carry the story beyond the day.", description: "Plan communications and documentation before, during and after a gathering.", capabilities: ["Communications planning", "Campaign coordination", "Content and copy", "Live event communications", "Documentation and reporting"], href: "/what-we-do/event-communications", photo: "https://images.unsplash.com/photo-1638957835514-224c57ffe617?auto=format&fit=crop&w=960&q=80" },
];

const experiences = [
  { slug: "generation-mental-health-conference", title: "Generation Mental Health Conference", role: "Conference Chair", detail: "300+ participants · 25+ countries · 20+ volunteers · 10+ international organisations", category: "Founder experience", image: "https://images.unsplash.com/photo-1638957835514-224c57ffe617?auto=format&fit=crop&w=1500&q=85", alt: "Illustrative photograph of an audience in a bright event hall" },
  { slug: "africa-childcare-forum-2026", title: "Africa Childcare Forum 2026", role: "Event Social Media Lead", detail: "Mombasa, Kenya · 13–15 October 2026", category: "Founder experience", image: "https://images.unsplash.com/photo-1787767296743-b59cbed3809d?auto=format&fit=crop&w=1500&q=85", alt: "Illustrative photograph of people speaking together in a public place" },
  { slug: "tedx-riara-university", title: "TEDxRiaraUniversity", role: "Previous organiser and TEDx licencee experience", detail: "105 attendees · with Riara University · speaker coordination · programme planning", category: "Founder experience", image: "https://images.unsplash.com/photo-1638957835514-224c57ffe617?auto=format&fit=crop&w=1500&q=85", alt: "Illustrative photograph of an audience listening to a talk" },
  { slug: "gor-mahia-book-launch", title: "Gor Mahia Book Launch", role: "Event Management Team", detail: "Cultural book launch · 200+ attendees", category: "Founder experience", image: "https://images.unsplash.com/photo-1786772444593-63542e7d0618?auto=format&fit=crop&w=1500&q=85", alt: "Illustrative photograph of a public gathering" },
];

const platforms = [
  { name: "FuckUp Nights Nairobi", state: "In development · subject to licensing", href: "/platforms/fuckup-nights-nairobi" },
  { name: "TEDx Countdown", state: "Proposed · subject to permissions", href: "/platforms/tedx-countdown" },
  { name: "The Gathering Summit", state: "In development · proposed platform", href: "/platforms/the-gathering-summit" },
];

const faq = [
  ["What can The Gathering & Co. help us with?", "We work across event strategy, conferences and convenings, management and production, brand experiences, partnerships, community engagement and event communications."],
  ["Does every portfolio item represent a company project?", "No. The listed examples are explicitly identified as founder experience. They are not represented as engagements delivered or commissioned by The Gathering & Co."],
  ["Are the platforms already operating?", "They are proposed or in development. FuckUp Nights Nairobi and TEDx Countdown remain subject to relevant licensing or permissions. No unconfirmed dates are listed."],
  ["How do we begin?", "Share the purpose, audience, format and timing through the project enquiry. The team can then understand what you are trying to make possible."],
  ["Can I collaborate on a project?", "Yes. Use the Work With Us page to share your area of expertise. Collaborators may be engaged project by project; this is not an employment application."],
];

const principles = [
  ["Purpose before production", "Start by understanding what the gathering should achieve."],
  ["People make the experience", "The people in the room give the gathering its meaning."],
  ["The details matter", "Careful coordination shapes what guests notice and what they do not."],
  ["Different perspectives make better conversations", "Make space for varied experiences, ideas and viewpoints."],
  ["A gathering should leave something behind", "Carry forward relationships, learning and opportunities beyond the day."],
];

export default function HomeExperience() {
  const [activeService, setActiveService] = useState(0);
  const service = services[activeService];
  const cmsHome = useCmsPage("home");
  const publishedHome = cmsHome?.status === "Published" ? cmsHome : undefined;
  const heroPhoto = useCmsMediaUrl(publishedHome?.image);
  const heroProofPoints = publishedHome?.heroProofPoints?.filter(Boolean);
  const primaryActionUrl = safeCmsHref(publishedHome?.primaryActionUrl ?? "") || "/what-we-do";
  const secondaryActionUrl = safeCmsHref(publishedHome?.secondaryActionUrl ?? "") || "/start-a-project";
  const sceneKey = publishedHome?.replaceDefaultSections
    ? `custom:${(publishedHome.sections ?? []).map((section) => section.id).join(",")}`
    : "default";

  return <div className="reference-site">
    <SiteHeader />
    <main id="main-content" tabIndex={-1}>
      <section className="reference-hero" id="hero" aria-labelledby="hero-title">
        <div className="reference-hero-photo" role="img" aria-label="Illustrative image of an audience gathered for a talk" style={heroPhoto ? { backgroundImage: `url("${heroPhoto}")` } : undefined} />
        <div className="reference-hero-shade" />
        <div className="reference-hero-copy" data-motion="rise">
          <p className="reference-kicker"><span className="live-dot" /> {publishedHome?.heroEyebrow ?? "Nairobi · Across Africa · Beyond"}</p>
          <h1 id="hero-title">{publishedHome?.title ?? "Good things happen when people come together."}</h1>
          <p className="reference-lead">{publishedHome?.lead ?? "We create and deliver meaningful gatherings, experiences and convenings that bring people, ideas and opportunities into the same room."}</p>
          <div className="reference-proof">{(heroProofPoints ?? ["Purpose before production", "People make the experience"]).map((point, index) => <span key={`${point}-${index}`}><b>{String(index + 1).padStart(2, "0")}</b> {point}</span>)}</div>
          <div className="reference-actions"><Link className="reference-pill" href={primaryActionUrl}>{publishedHome?.primaryActionLabel || "Explore what we do"} <span aria-hidden="true">↗</span></Link><Link className="reference-text-link" href={secondaryActionUrl}>{publishedHome?.secondaryActionLabel || "Start a conversation"} <span aria-hidden="true">↗</span></Link><BookCallLink /></div>
        </div>
        <div className="hero-caption hero-caption-one"><span className="caption-wave"><i/><i/><i/><i/></span><span>{publishedHome?.heroCaptionOne ?? "Purpose makes a gathering matter."}</span></div>
        <div className="hero-caption hero-caption-two"><span className="caption-wave"><i/><i/><i/><i/></span><span>{publishedHome?.heroCaptionTwo ?? "People make the experience."}</span></div>
        <div className="hero-curves" aria-hidden="true"><i/><i/><i/></div>
        <div className="hero-bottom-label"><span>{publishedHome?.heroBottomLeft ?? "GOOD THINGS HAPPEN WHEN PEOPLE COME TOGETHER"}</span><span>{publishedHome?.heroBottomRight ?? "NAIROBI / KE"}</span></div>
      </section>

      {publishedHome?.replaceDefaultSections ? <CmsPageBuilder sections={publishedHome.sections ?? []} /> : <>
      <section className="reference-sheet purpose-section has-watermark" id="purpose"><BrandWatermark position="top-right" />
        <div className="reference-section-head" data-motion="rise"><p className="reference-kicker">01 / A reason to gather</p><h2>Every gathering<br />begins with a <em>reason.</em></h2><p className="reference-section-lead">Some gatherings create opportunities. Others exchange ideas, celebrate progress or address challenges that matter.</p></div>
        <div className="purpose-stage">
          <div className="purpose-stage-label"><span>THE QUESTION</span><span>THE EXPERIENCE</span></div>
          <div className="purpose-rows">
            {[["What needs to happen?", "A gathering with a clear objective."], ["Who needs to be in the room?", "The right people and perspectives."], ["What should stay with them?", "Learning, relationships and possibility."]].map(([question, answer], index) => <div className="purpose-row" key={question} data-motion="rise"><span className="purpose-index">0{index + 1}</span><p>{question}</p><span className="purpose-arrow" aria-hidden="true">→</span><p>{answer}</p></div>)}
          </div>
          <div className="purpose-wave" aria-hidden="true">{Array.from({ length: 28 }, (_, index) => <i key={index} style={{ "--bar": `${10 + ((index * 17) % 42)}px` } as React.CSSProperties} />)}</div>
        </div>
        <p className="purpose-footnote">We begin with the reason, then shape the room around it.</p>
      </section>

      <section className="reference-sheet service-section" id="what-we-do">
        <div className="reference-section-head service-section-head" data-motion="rise"><p className="reference-kicker">02 / What we do</p><h2>Purposeful work.<br /><em>Thoughtfully delivered.</em></h2><p className="reference-section-lead">Choose a capability to see how we can contribute.</p></div>
        <div className="service-explorer">
          <div className="service-tabs" role="tablist" aria-label="Service capabilities">{services.map((item, index) => <button className={index === activeService ? "service-tab service-tab-active" : "service-tab"} type="button" role="tab" aria-selected={index === activeService} aria-controls="service-detail" id={`service-tab-${index}`} key={item.title} onClick={() => setActiveService(index)}><span>0{index + 1}</span><span>{item.title}</span><b aria-hidden="true">↗</b></button>)}</div>
          <article className="service-detail" id="service-detail" role="tabpanel" aria-labelledby={`service-tab-${activeService}`}>
            <div className="service-detail-photo" role="img" aria-label="Illustrative gathering photograph" style={{ backgroundImage: `url("${service.photo}")` }}><span>ILLUSTRATIVE IMAGE · NOT A PROJECT PHOTOGRAPH</span></div>
            <p className="reference-kicker">{service.short}</p><h3>{service.title}</h3><p className="service-detail-copy">{service.description}</p>
            <ul>{service.capabilities.map((capability) => <li key={capability}>{capability}</li>)}</ul>
            <Link className="reference-text-link" href={service.href}>Explore this service <span aria-hidden="true">↗</span></Link>
          </article>
        </div>
      </section>

      <section className="reference-sheet experience-section" id="experiences">
        <div className="reference-section-head experience-head" data-motion="rise"><p className="reference-kicker">03 / Selected experience</p><h2>Ideas are important.<br /><em>So is bringing them to life.</em></h2><p className="reference-section-lead">These examples are attributed to Jack&apos;s previous individual experience. They are not presented as company contracts.</p></div>
        <div className="experience-hold"><div className="experience-track">{experiences.map((item, index) => <article className="experience-card" key={item.slug}>
          <div className="experience-photo" role="img" aria-label={item.alt} style={{ backgroundImage: `linear-gradient(180deg, transparent 50%, rgba(27,20,17,.76)), url("${item.image}")` }}><span className="experience-photo-note">ILLUSTRATIVE PHOTO<br />NOT A PROJECT IMAGE</span><span className="experience-card-number">0{index + 1}</span><span className="experience-card-place">{item.category.toUpperCase()}</span></div>
          <div className="experience-card-copy"><span className="experience-tag"><i/> {item.category}</span><h3>{item.title}</h3><p>{item.role}</p><p className="experience-card-detail">{item.detail}</p><Link className="reference-text-link" href={`/experiences/${item.slug}`}>Read this experience <span aria-hidden="true">↗</span></Link></div>
        </article>)}</div></div>
        <div className="experience-controls"><span>SCROLL TO EXPLORE</span><span className="experience-progress"><i /></span><span>0{experiences.length} EXPERIENCES</span></div>
      </section>

      <section className="reference-sheet team-experience-section" id="people">
        <div className="reference-section-head" data-motion="rise"><p className="reference-kicker">04 / The people behind it</p><h2>A focused team.<br /><em>Shared responsibility.</em></h2><p className="reference-section-lead">Confirmed leadership, supported by project-specific collaborators and specialist expertise.</p></div>
        <div className="leadership-editorial">
          <article className="leader-tile"><div className="leader-photo-placeholder"><span>JS</span><small>APPROVED PORTRAIT SLOT</small></div><div><p className="reference-kicker">Founder & Chief Executive Officer</p><h3>Jack Sedah Jr.</h3><p>Leads the vision, strategy and overall direction of The Gathering & Co.</p></div></article>
          <article className="leadership-facts"><p className="reference-kicker">What guides the work</p><div className="principle-list">{principles.map(([title, copy], index) => <div className="principle-line" key={title}><span>0{index + 1}</span><div><h4>{title}</h4><p>{copy}</p></div></div>)}</div><Link className="reference-text-link" href="/our-team">Meet the team <span aria-hidden="true">↗</span></Link></article>
        </div>
      </section>

      <section className="reference-sheet platform-section has-watermark" id="platforms"><BrandWatermark position="left" />
        <div className="reference-section-head" data-motion="rise"><p className="reference-kicker">05 / Our platforms</p><h2>Gatherings that<br /><em>become something more.</em></h2><p className="reference-section-lead">Original platform concepts, shown with their current development status.</p></div>
        <div className="platform-shelf">{platforms.map((platform, index) => <Link className={`platform-chip platform-chip-${index + 1}`} href={platform.href} key={platform.name}><span className="platform-chip-index">0{index + 1}</span><span className="platform-chip-title">{platform.name}</span><span className="platform-chip-status">{platform.state}</span><span className="platform-chip-arrow" aria-hidden="true">↗</span></Link>)}</div>
      </section>

      <PartnersCarousel />

      <section className="reference-sheet process-section" id="approach">
        <div className="reference-section-head process-head" data-motion="rise"><p className="reference-kicker">07 / Our approach</p><h2>From the first idea<br />to the <em>final experience.</em></h2><p className="reference-section-lead">Six stages, grouped into three deliberate movements.</p></div>
        <div className="process-stack">{[["01—02", "Discover & conceptualise", "Understand the objective and audience. Shape the concept, format and programme."], ["03—04", "Design & coordinate", "Create the environment and journey. Align people, partners, suppliers and operations."], ["05—06", "Produce & extend", "Deliver with care. Capture learning, maintain relationships and explore what comes next."]].map(([num, title, copy], index) => <article className={`process-card process-card-${index + 1}`} key={num}><span className="process-card-number">{num}</span><div><p className="reference-kicker">MOVEMENT 0{index + 1}</p><h3>{title}</h3><p>{copy}</p></div><span className="process-card-mark" aria-hidden="true">{["◌", "⌁", "✳"][index]}</span></article>)}</div>
      </section>

      <section className="reference-sheet insight-section" id="insights">
        <div className="insight-copy"><p className="reference-kicker">08 / Notes & perspectives</p><h2>Ideas worth<br /><em>carrying forward.</em></h2><p>Perspectives, reflections and notes from the gatherings we help create.</p><Link className="reference-text-link" href="/insights">Visit Insights <span aria-hidden="true">↗</span></Link></div>
        <div className="insight-signup"><p className="reference-kicker">Notes from the room</p><h3>Occasional updates, worth opening.</h3><p>New gatherings, upcoming events and what we&apos;re learning, a few times a year. No spam, and you can leave with one click.</p><a className="reference-text-link" href="#newsletter">Join the list <span aria-hidden="true">↓</span></a></div>
      </section>

      <section className="reference-sheet faq-section has-watermark" id="questions"><BrandWatermark position="bottom-left" />
        <div className="faq-section-head"><p className="reference-kicker">09 / Questions, answered plainly</p><h2>Good to know.</h2><p>Still have a question? <Link href="/contact">Start a conversation</Link>.</p></div>
        <div className="faq-list">{faq.map(([question, answer]) => <details className="faq-item" key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div>
      </section>

      <section className="reference-cta has-watermark" id="start"><BrandWatermark tone="dark" position="right" />
        <div className="reference-cta-photo" role="img" aria-label="Illustrative image of a gathering in a bright hall" />
        <div className="reference-cta-shade" />
        <div className="reference-cta-copy"><p className="reference-kicker">Every gathering begins with a reason</p><h2>What are you bringing people together for?</h2><p>Tell us what you are planning, what you want to bring to life or what kind of collaboration you have in mind.</p><div className="reference-actions"><Link className="reference-pill" href="/start-a-project">Start a project <span aria-hidden="true">↗</span></Link><BookCallLink /></div></div>
        <span className="reference-cta-note">ILLUSTRATIVE IMAGE · NOT COMPANY PROJECT PHOTOGRAPHY</span>
      </section>
      </>}
    </main>
    <SiteFooter />
    <ScrollScenes key={sceneKey} />
  </div>;
}
