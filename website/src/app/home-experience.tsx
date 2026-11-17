"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteFooter, SiteHeader } from "./site-chrome";
import ScrollScenes from "./scroll-scenes";
import { useCmsPage } from "./use-cms-page";
import CmsPageBuilder from "./cms-page-builder";
import PartnersCarousel, { ClientsWall } from "./partners-carousel";
import { safeCmsHref } from "./cms-content";
import { useCmsMediaUrl } from "./cms-media";
import { BookCallLink } from "./contact-links";
import { AnimatedIcon } from "./animated-icons";
import BrandWatermark from "./brand-watermark";
import { Md } from "./cms-render";







export type HomeService = { title: string; short: string; description: string; capabilities: string[]; href: string; photo: string };
export type HomeProject = { slug: string; title: string; role: string; detail: string; category: string; image: string; alt: string };
export type HomeLeader = { initials: string; name: string; role: string; copy: string; photo?: string };
export type HomePlatform = { name: string; state: string; href: string };
export type HomeItem = { label?: string; title: string; text?: string };
export type HomeBlock = { hidden: boolean; eyebrow: string; heading: string; headingAccent: string; intro: string; body: string; items: HomeItem[]; buttonLabel: string; buttonUrl: string };
export type HomeData = {
  services: HomeService[];
  projects: HomeProject[];
  leaders: HomeLeader[];
  platforms: HomePlatform[];
  faqs: [string, string][];
  principles: HomeItem[];
  purpose: HomeBlock;
  approach: HomeBlock;
  cta: HomeBlock;
  /** Upcoming events (up to three), shown near the top of the page when there are any. */
  upcoming: { slug: string; title: string; day: string; month: string; when: string; where: string; register: boolean }[];
};

function Heading({ block }: { block: HomeBlock }) {
  return <><Md text={block.heading} />{block.headingAccent && <>{block.heading && <br />}<em><Md text={block.headingAccent} /></em></>}</>;
}

const NUMBER_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

export default function HomeExperience({ data }: { data: HomeData }) {
  const { services, projects: experiences, leaders, platforms, faqs: faq, principles, purpose, approach, cta, upcoming } = data;
  const [activeService, setActiveService] = useState(0);
  const service = services[Math.min(activeService, services.length - 1)];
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
        <div className="reference-hero-photo" role="img" aria-label="An audience gathered for a talk" style={heroPhoto ? { backgroundImage: `url("${heroPhoto}")` } : undefined} />
        <div className="reference-hero-shade" />
        <div className="reference-hero-copy" data-motion="rise">
          <p className="reference-kicker"><span className="live-dot" /> {publishedHome?.heroEyebrow ?? "Nairobi · Across Africa · Beyond"}</p>
          <h1 id="hero-title">{publishedHome?.title ?? "Good things happen when people come together."}</h1>
          <p className="reference-lead">{publishedHome?.lead ?? "We create and deliver meaningful gatherings, experiences and convenings that bring people, ideas and opportunities into the same room."}</p>
          <div className="reference-proof">{(heroProofPoints ?? ["Purpose before production", "People make the experience"]).map((point, index) => <span key={`${point}-${index}`}><b>{String(index + 1).padStart(2, "0")}</b> {point}</span>)}</div>
          <div className="reference-actions"><Link className="reference-pill" href={primaryActionUrl}>{publishedHome?.primaryActionLabel || "Explore what we do"}</Link><Link className="reference-text-link icon-trigger" href={secondaryActionUrl}><AnimatedIcon name="chat" /><span className="icon-label">{publishedHome?.secondaryActionLabel || "Start a conversation"}</span></Link><BookCallLink /></div>
        </div>
        <div className="hero-caption hero-caption-one"><span className="caption-wave"><i/><i/><i/><i/></span><span>{publishedHome?.heroCaptionOne ?? "Purpose makes a gathering matter."}</span></div>
        <div className="hero-caption hero-caption-two"><span className="caption-wave"><i/><i/><i/><i/></span><span>{publishedHome?.heroCaptionTwo ?? "People make the experience."}</span></div>
        <div className="hero-curves" aria-hidden="true"><i/><i/><i/></div>
        <div className="hero-bottom-label"><span>{publishedHome?.heroBottomLeft ?? "GOOD THINGS HAPPEN WHEN PEOPLE COME TOGETHER"}</span><span>{publishedHome?.heroBottomRight ?? "NAIROBI / KE"}</span></div>
      </section>

      {publishedHome?.replaceDefaultSections ? <CmsPageBuilder sections={publishedHome.sections ?? []} /> : <>
      {upcoming.length > 0 && <section className="reference-sheet home-upcoming-section" id="upcoming" aria-labelledby="home-upcoming-title">
        <div className="home-upcoming-head"><p className="reference-kicker">Coming up</p><h2 id="home-upcoming-title">Join us at our <em>next gathering.</em></h2><Link className="reference-text-link" href="/events">All events</Link></div>
        <div className="cms-event-list home-upcoming">{upcoming.map((event) => <Link key={event.slug} className="cms-event-row" href={`/events/${event.slug}`}>
          <span className="cms-event-date"><b>{event.day}</b><span>{event.month}</span></span>
          <span className="cms-event-row-copy"><span className="cms-event-row-meta">{event.when}{event.where && ` · ${event.where}`}</span><h3><Md text={event.title} /></h3></span>
          <span className={`cms-event-action${event.register ? "" : " cms-event-action-quiet"}`} aria-hidden="true">{event.register ? "Register" : "Details"}</span>
        </Link>)}</div>
      </section>}
      {!purpose.hidden && <section className="reference-sheet purpose-section has-watermark" id="purpose"><BrandWatermark position="top-right" />
        <div className="reference-section-head" data-motion="rise"><p className="reference-kicker"><Md text={purpose.eyebrow} /></p><h2><Heading block={purpose} /></h2>{purpose.intro && <p className="reference-section-lead"><Md text={purpose.intro} /></p>}</div>
        <div className="purpose-stage">
          <div className="purpose-stage-label"><span>THE QUESTION</span><span>THE EXPERIENCE</span></div>
          <div className="purpose-rows">
            {purpose.items.map((item, index) => <div className="purpose-row" key={item.title} data-motion="rise"><span className="purpose-index">{item.label ?? String(index + 1).padStart(2, "0")}</span><p><Md text={item.title} /></p><span className="purpose-arrow" aria-hidden="true">→</span><p><Md text={item.text} /></p></div>)}
          </div>
          <div className="purpose-wave" aria-hidden="true">{Array.from({ length: 28 }, (_, index) => <i key={index} style={{ "--bar": `${10 + ((index * 17) % 42)}px` } as React.CSSProperties} />)}</div>
        </div>
        {purpose.body && <p className="purpose-footnote"><Md text={purpose.body} /></p>}
      </section>}

      <section className="reference-sheet service-section" id="what-we-do">
        <div className="reference-section-head service-section-head" data-motion="rise"><p className="reference-kicker">02 / What we do</p><h2>From the first idea<br /><em>to the event day.</em></h2><p className="reference-section-lead">{NUMBER_WORDS[services.length] ?? services.length} ways we help. Choose one to see more.</p></div>
        <div className="service-explorer">
          <div className="service-tabs" role="tablist" aria-label="Service capabilities">{services.map((item, index) => <button className={index === activeService ? "service-tab service-tab-active" : "service-tab"} type="button" role="tab" aria-selected={index === activeService} aria-controls="service-detail" id={`service-tab-${index}`} key={item.title} onClick={() => setActiveService(index)}><span>{String(index + 1).padStart(2, "0")}</span><span><Md text={item.title} /></span></button>)}</div>
          <article className="service-detail" id="service-detail" role="tabpanel" aria-labelledby={`service-tab-${activeService}`}>
            <div className="service-detail-photo" role="img" aria-label={`Photograph for ${service.title}`} style={{ backgroundImage: `url("${service.photo}")` }} />
            <p className="reference-kicker">{service.short}</p><h3><Md text={service.title} /></h3><p className="service-detail-copy"><Md text={service.description} /></p>
            <ul>{service.capabilities.map((capability) => <li key={capability}>{capability}</li>)}</ul>
            <Link className="reference-text-link" href={service.href}>Explore this service</Link>
          </article>
        </div>
      </section>

      <section className="reference-sheet experience-section" id="experiences">
        <div className="reference-section-head experience-head" data-motion="rise"><p className="reference-kicker">03 / Our work</p><h2>Ideas are important.<br /><em>So is bringing them to life.</em></h2><p className="reference-section-lead">Conferences, forums and launches we have hosted, delivered and supported.</p></div>
        <div className="experience-hold"><div className="experience-track">{experiences.map((item, index) => <article className="experience-card" key={item.slug}>
          <div className="experience-photo" role="img" aria-label={item.alt} style={{ backgroundImage: `linear-gradient(180deg, transparent 50%, rgba(27,20,17,.76)), url("${item.image}")` }}><span className="experience-card-number">{String(index + 1).padStart(2, "0")}</span><span className="experience-card-place">{item.category.toUpperCase()}</span></div>
          <div className="experience-card-copy"><span className="experience-tag"><i/> {item.category}</span><h3><Md text={item.title} /></h3><p>{item.role}</p><p className="experience-card-detail">{item.detail}</p><Link className="reference-text-link" href={`/experiences/${item.slug}`}>Read more</Link></div>
        </article>)}</div></div>
        <div className="experience-controls"><span>SCROLL TO EXPLORE</span><span className="experience-progress"><i /></span><span>{String(experiences.length).padStart(2, "0")} PROJECTS</span></div>
      </section>

      <section className="reference-sheet team-experience-section" id="people">
        <div className="reference-section-head" data-motion="rise"><p className="reference-kicker">04 / The people behind it</p><h2>A focused team.<br /><em>Shared responsibility.</em></h2><p className="reference-section-lead">A leadership team of {NUMBER_WORDS[leaders.length]?.toLowerCase() ?? leaders.length}, with trusted specialists brought in for each project.</p></div>
        <div className="leadership-editorial">
          <div className="leader-list">{leaders.map((leader) => <article className="leader-row" key={leader.name}>{leader.photo ? <span className="leader-initials leader-photo-small" aria-hidden="true" style={{ backgroundImage: `url("${leader.photo}")` }} /> : <span className="leader-initials" aria-hidden="true">{leader.initials}</span>}<div><p className="reference-kicker">{leader.role}</p><h3>{leader.name}</h3><p>{leader.copy}</p></div></article>)}</div>
          <article className="leadership-facts"><p className="reference-kicker">What guides the work</p><div className="principle-list">{principles.map((item, index) => <div className="principle-line" key={item.title}><span>{item.label ?? String(index + 1).padStart(2, "0")}</span><div><h4><Md text={item.title} /></h4><p><Md text={item.text} /></p></div></div>)}</div><Link className="reference-text-link" href="/our-team">Meet the team</Link></article>
        </div>
      </section>

      <section className="reference-sheet platform-section has-watermark" id="platforms"><BrandWatermark position="left" />
        <div className="reference-section-head" data-motion="rise"><p className="reference-kicker">05 / Our platforms</p><h2>Gatherings that<br /><em>become something more.</em></h2><p className="reference-section-lead">Original platform concepts, shown with their current development status.</p></div>
        <div className="platform-shelf">{platforms.map((platform, index) => <Link className={`platform-chip platform-chip-${index + 1}`} href={platform.href} key={platform.name}><span className="platform-chip-index">{String(index + 1).padStart(2, "0")}</span><span className="platform-chip-title">{platform.name}</span><span className="platform-chip-status">{platform.state}</span><span className="platform-chip-arrow row-button" aria-hidden="true">View</span></Link>)}</div>
      </section>

      <ClientsWall />
      <PartnersCarousel />

      {!approach.hidden && <section className="reference-sheet process-section" id="approach">
        <div className="reference-section-head process-head" data-motion="rise"><p className="reference-kicker"><Md text={approach.eyebrow} /></p><h2><Heading block={approach} /></h2>{approach.intro && <p className="reference-section-lead"><Md text={approach.intro} /></p>}</div>
        <div className="process-stack">{approach.items.map((item, index) => <article className={`process-card process-card-${(index % 3) + 1}`} key={item.title}><span className="process-card-number">{item.label ?? String(index + 1).padStart(2, "0")}</span><div><p className="reference-kicker">PART {String(index + 1).padStart(2, "0")}</p><h3><Md text={item.title} /></h3><p><Md text={item.text} /></p></div><span className="process-card-mark" aria-hidden="true">{["◌", "⌁", "✳"][index % 3]}</span></article>)}</div>
      </section>}

      <section className="reference-sheet insight-section" id="insights">
        <div className="insight-copy"><p className="reference-kicker">08 / Notes & perspectives</p><h2>Ideas worth<br /><em>carrying forward.</em></h2><p>Perspectives, reflections and notes from the gatherings we help create.</p><Link className="reference-text-link" href="/insights">Visit Insights</Link></div>
        <div className="insight-signup"><p className="reference-kicker">Notes from the room</p><h3>News from The Gathering & Co.</h3><p>New gatherings, upcoming events and what we are learning, a few times a year. Unsubscribe with one click.</p><a className="reference-text-link" href="#newsletter">Join the list</a></div>
      </section>

      <section className="reference-sheet faq-section has-watermark" id="questions"><BrandWatermark position="bottom-left" />
        <div className="faq-section-head"><p className="reference-kicker">09 / Questions</p><h2>Good to know.</h2><p>Still have a question? <Link href="/contact">Start a conversation</Link>.</p></div>
        <div className="faq-list">{faq.map(([question, answer]) => <details className="faq-item" key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div>
      </section>

      <section className="reference-cta has-watermark" id="start"><BrandWatermark tone="dark" position="right" />
        <div className="reference-cta-photo" role="img" aria-label="A gathering in a bright hall" />
        <div className="reference-cta-shade" />
        <div className="reference-cta-copy"><p className="reference-kicker"><Md text={cta.eyebrow} /></p><h2><Heading block={cta} /></h2>{cta.intro && <p><Md text={cta.intro} /></p>}<div className="reference-actions"><Link className="reference-pill" href={cta.buttonUrl || "/start-a-project"}>{cta.buttonLabel || "Start a project"}</Link><BookCallLink /></div></div>
      </section>
      </>}
    </main>
    <SiteFooter />
    <ScrollScenes key={sceneKey} />
  </div>;
}
