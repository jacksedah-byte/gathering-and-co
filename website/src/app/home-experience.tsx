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
import { HOME_HERO } from "../../convex/positioning";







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
  /** Editable headings of the homepage's built-in sections (Page sections in the CMS). */
  heads: Record<"promise" | "services" | "work" | "people" | "platforms" | "insights" | "faqs", HomeBlock>;
  /** Upcoming events (up to three), shown near the top of the page when there are any. */
  upcoming: { slug: string; title: string; day: string; month: string; when: string; where: string; register: boolean }[];
};

function Heading({ block }: { block: HomeBlock }) {
  return <><Md text={block.heading} />{block.headingAccent && <>{block.heading && <br />}<em><Md text={block.headingAccent} /></em></>}</>;
}

const NUMBER_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

export default function HomeExperience({ data }: { data: HomeData }) {
  const { services, projects: experiences, leaders, platforms, faqs: faq, principles, purpose, approach, cta, upcoming, heads } = data;
  const counted = (text: string, count: number) => text.replace(/(of )?\{count\}/g, (_match, of?: string) => { const word = NUMBER_WORDS[count] ?? String(count); return of ? `${of}${word.toLowerCase()}` : word; });
  const [activeService, setActiveService] = useState(0);
  const service = services[Math.min(activeService, services.length - 1)];
  const cmsHome = useCmsPage("home");
  const publishedHome = cmsHome?.status === "Published" ? cmsHome : undefined;
  const heroPhoto = useCmsMediaUrl(publishedHome?.image);
  const heroProofPoints = publishedHome?.heroProofPoints?.filter(Boolean);
  const primaryActionUrl = safeCmsHref(publishedHome?.primaryActionUrl ?? "") || HOME_HERO.primaryActionUrl;
  const secondaryActionUrl = safeCmsHref(publishedHome?.secondaryActionUrl ?? "") || HOME_HERO.secondaryActionUrl;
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
          <p className="reference-kicker"><span className="live-dot" /> <Md text={publishedHome?.heroEyebrow ?? HOME_HERO.heroEyebrow} /></p>
          <h1 id="hero-title"><Md text={publishedHome?.title ?? HOME_HERO.title} /></h1>
          <p className="reference-lead"><Md text={publishedHome?.lead ?? HOME_HERO.lead} /></p>
          <div className="reference-proof">{(heroProofPoints ?? HOME_HERO.heroProofPoints).map((point, index) => <span key={`${point}-${index}`}><b>{String(index + 1).padStart(2, "0")}</b> <Md text={point} /></span>)}</div>
          <div className="reference-actions"><Link className="reference-pill" href={primaryActionUrl}><Md text={publishedHome?.primaryActionLabel || HOME_HERO.primaryActionLabel} /></Link><Link className="reference-text-link icon-trigger" href={secondaryActionUrl}><AnimatedIcon name="chat" /><span className="icon-label"><Md text={publishedHome?.secondaryActionLabel || HOME_HERO.secondaryActionLabel} /></span></Link><BookCallLink /></div>
        </div>
        <div className="hero-caption hero-caption-one"><span className="caption-wave"><i/><i/><i/><i/></span><span><Md text={publishedHome?.heroCaptionOne ?? "Purpose makes a gathering matter."} /></span></div>
        <div className="hero-caption hero-caption-two"><span className="caption-wave"><i/><i/><i/><i/></span><span><Md text={publishedHome?.heroCaptionTwo ?? "People make the experience."} /></span></div>
        <div className="hero-curves" aria-hidden="true"><i/><i/><i/></div>
        <div className="hero-bottom-label"><span><Md text={publishedHome?.heroBottomLeft ?? "GOOD THINGS HAPPEN WHEN PEOPLE COME TOGETHER"} /></span><span><Md text={publishedHome?.heroBottomRight ?? "NAIROBI / KE"} /></span></div>
      </section>

      {publishedHome?.replaceDefaultSections ? <CmsPageBuilder sections={publishedHome.sections ?? []} /> : <>
      {upcoming.length > 0 && <section className="reference-sheet home-upcoming-section" id="upcoming" aria-labelledby="home-upcoming-title">
        <div className="home-upcoming-head"><p className="reference-kicker">Coming up</p><h2 id="home-upcoming-title">Join us at our <em>next gathering.</em></h2><Link className="reference-text-link" href="/events">All events</Link></div>
        <div className="cms-event-list home-upcoming">{upcoming.map((event) => <Link key={event.slug} className="cms-event-row" href={`/events/${event.slug}`}>
          <span className="cms-event-date"><b><Md text={event.day} /></b><span><Md text={event.month} /></span></span>
          <span className="cms-event-row-copy"><span className="cms-event-row-meta">{event.when}{event.where && ` · ${event.where}`}</span><h3><Md text={event.title} /></h3></span>
          <span className={`cms-event-action${event.register ? "" : " cms-event-action-quiet"}`} aria-hidden="true">{event.register ? "Register" : "Details"}</span>
        </Link>)}</div>
      </section>}
      {!heads.promise.hidden && <section className="reference-sheet promise-section has-watermark" id="why-us" aria-labelledby="promise-title"><BrandWatermark position="top-right" />
        <div className="reference-section-head" data-motion="rise"><p className="reference-kicker"><Md text={heads.promise.eyebrow} /></p><h2 id="promise-title"><Heading block={heads.promise} /></h2>{heads.promise.intro && <p className="reference-section-lead"><Md text={heads.promise.intro} /></p>}</div>
        <div className="promise-grid">{heads.promise.items.map((item, index) => <article className="promise-card" key={item.title} data-motion="rise"><span className="promise-card-number">{item.label ?? String(index + 1).padStart(2, "0")}</span><h3><Md text={item.title} /></h3>{item.text && <p><Md text={item.text} /></p>}</article>)}</div>
        {heads.promise.buttonLabel && heads.promise.buttonUrl && <Link className="reference-text-link" href={heads.promise.buttonUrl}><Md text={heads.promise.buttonLabel} /></Link>}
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

      <section className="reference-sheet service-section" id="what-we-do" hidden={heads.services.hidden || undefined}>
        <div className="reference-section-head service-section-head" data-motion="rise"><p className="reference-kicker"><Md text={heads.services.eyebrow} /></p><h2><Heading block={heads.services} /></h2>{heads.services.intro && <p className="reference-section-lead"><Md text={counted(heads.services.intro, services.length)} /></p>}</div>
        <div className="service-explorer">
          <div className="service-tabs" role="tablist" aria-label="Service capabilities">{services.map((item, index) => <button className={index === activeService ? "service-tab service-tab-active" : "service-tab"} type="button" role="tab" aria-selected={index === activeService} aria-controls="service-detail" id={`service-tab-${index}`} key={item.title} onClick={() => setActiveService(index)}><span>{String(index + 1).padStart(2, "0")}</span><span><Md text={item.title} /></span></button>)}</div>
          <article className="service-detail" id="service-detail" role="tabpanel" aria-labelledby={`service-tab-${activeService}`}>
            <div className="service-detail-photo" role="img" aria-label={`Photograph for ${service.title}`} style={{ backgroundImage: `url("${service.photo}")` }} />
            <p className="reference-kicker"><Md text={service.short} /></p><h3><Md text={service.title} /></h3><p className="service-detail-copy"><Md text={service.description} /></p>
            <ul>{service.capabilities.map((capability) => <li key={capability}><Md text={capability} /></li>)}</ul>
            <Link className="reference-text-link" href={service.href}>Explore this service</Link>
          </article>
        </div>
      </section>

      <section className="reference-sheet experience-section" id="experiences" hidden={heads.work.hidden || undefined}>
        <div className="reference-section-head experience-head" data-motion="rise"><p className="reference-kicker"><Md text={heads.work.eyebrow} /></p><h2><Heading block={heads.work} /></h2>{heads.work.intro && <p className="reference-section-lead"><Md text={heads.work.intro} /></p>}</div>
        <div className="experience-hold"><div className="experience-track">{experiences.map((item, index) => <article className="experience-card" key={item.slug}>
          <div className="experience-photo" role="img" aria-label={item.alt} style={{ backgroundImage: `linear-gradient(180deg, transparent 50%, rgba(27,20,17,.76)), url("${item.image}")` }}><span className="experience-card-number">{String(index + 1).padStart(2, "0")}</span><span className="experience-card-place">{item.category.toUpperCase()}</span></div>
          <div className="experience-card-copy"><span className="experience-tag"><i/> {item.category}</span><h3><Md text={item.title} /></h3><p>{item.role}</p><p className="experience-card-detail">{item.detail}</p><Link className="reference-text-link" href={`/experiences/${item.slug}`}>Read more</Link></div>
        </article>)}</div></div>
        <div className="experience-controls"><span>SCROLL TO EXPLORE</span><span className="experience-progress"><i /></span><span>{String(experiences.length).padStart(2, "0")} PROJECTS</span></div>
      </section>

      <section className="reference-sheet team-experience-section" id="people" hidden={heads.people.hidden || undefined}>
        <div className="reference-section-head" data-motion="rise"><p className="reference-kicker"><Md text={heads.people.eyebrow} /></p><h2><Heading block={heads.people} /></h2>{heads.people.intro && <p className="reference-section-lead"><Md text={counted(heads.people.intro, leaders.length)} /></p>}</div>
        <div className="leadership-editorial">
          <div className="leader-list">{leaders.map((leader) => <article className="leader-row" key={leader.name}>{leader.photo ? <span className="leader-initials leader-photo-small" aria-hidden="true" style={{ backgroundImage: `url("${leader.photo}")` }} /> : <span className="leader-initials" aria-hidden="true"><Md text={leader.initials} /></span>}<div><p className="reference-kicker"><Md text={leader.role} /></p><h3><Md text={leader.name} /></h3><p><Md text={leader.copy} /></p></div></article>)}</div>
          <article className="leadership-facts"><p className="reference-kicker">What guides the work</p><div className="principle-list">{principles.map((item, index) => <div className="principle-line" key={item.title}><span>{item.label ?? String(index + 1).padStart(2, "0")}</span><div><h4><Md text={item.title} /></h4><p><Md text={item.text} /></p></div></div>)}</div><Link className="reference-text-link" href={heads.people.buttonUrl || "/our-team"}><Md text={heads.people.buttonLabel || "Meet the team"} /></Link></article>
        </div>
      </section>

      <section className="reference-sheet platform-section has-watermark" id="platforms" hidden={heads.platforms.hidden || undefined}><BrandWatermark position="left" />
        <div className="reference-section-head" data-motion="rise"><p className="reference-kicker"><Md text={heads.platforms.eyebrow} /></p><h2><Heading block={heads.platforms} /></h2>{heads.platforms.intro && <p className="reference-section-lead"><Md text={heads.platforms.intro} /></p>}</div>
        <div className="platform-shelf">{platforms.map((platform, index) => <Link className={`platform-chip platform-chip-${index + 1}`} href={platform.href} key={platform.name}><span className="platform-chip-index">{String(index + 1).padStart(2, "0")}</span><span className="platform-chip-title"><Md text={platform.name} /></span><span className="platform-chip-status"><Md text={platform.state} /></span><span className="platform-chip-arrow row-button" aria-hidden="true">View</span></Link>)}</div>
      </section>

      <ClientsWall />
      <PartnersCarousel />

      {!approach.hidden && <section className="reference-sheet process-section" id="approach">
        <div className="reference-section-head process-head" data-motion="rise"><p className="reference-kicker"><Md text={approach.eyebrow} /></p><h2><Heading block={approach} /></h2>{approach.intro && <p className="reference-section-lead"><Md text={approach.intro} /></p>}</div>
        <div className="process-stack">{approach.items.map((item, index) => <article className={`process-card process-card-${(index % 3) + 1}`} key={item.title}><span className="process-card-number">{item.label ?? String(index + 1).padStart(2, "0")}</span><div><p className="reference-kicker">PART {String(index + 1).padStart(2, "0")}</p><h3><Md text={item.title} /></h3><p><Md text={item.text} /></p></div><span className="process-card-mark" aria-hidden="true">{["◌", "⌁", "✳"][index % 3]}</span></article>)}</div>
      </section>}

      <section className="reference-sheet insight-section" id="insights" hidden={heads.insights.hidden || undefined}>
        <div className="insight-copy"><p className="reference-kicker"><Md text={heads.insights.eyebrow} /></p><h2><Heading block={heads.insights} /></h2>{heads.insights.intro && <p><Md text={heads.insights.intro} /></p>}<Link className="reference-text-link" href={heads.insights.buttonUrl || "/insights"}><Md text={heads.insights.buttonLabel || "Visit Insights"} /></Link></div>
        <div className="insight-signup"><p className="reference-kicker">Notes from the room</p><h3>News from The Gathering & Co.</h3><p>New gatherings, upcoming events and what we are learning, a few times a year. Unsubscribe with one click.</p><a className="reference-text-link" href="#newsletter">Join the list</a></div>
      </section>

      <section className="reference-sheet faq-section has-watermark" id="questions" hidden={heads.faqs.hidden || undefined}><BrandWatermark position="bottom-left" />
        <div className="faq-section-head"><p className="reference-kicker"><Md text={heads.faqs.eyebrow} /></p><h2><Heading block={heads.faqs} /></h2>{heads.faqs.intro && <p><Md text={heads.faqs.intro} /></p>}</div>
        <div className="faq-list">{faq.map(([question, answer]) => <details className="faq-item" key={question}><summary><Md text={question} /><span aria-hidden="true">+</span></summary><p><Md text={answer} /></p></details>)}</div>
      </section>

      <section className="reference-cta has-watermark" id="start"><BrandWatermark tone="dark" position="right" />
        <div className="reference-cta-photo" role="img" aria-label="A gathering in a bright hall" />
        <div className="reference-cta-shade" />
        <div className="reference-cta-copy"><p className="reference-kicker"><Md text={cta.eyebrow} /></p><h2><Heading block={cta} /></h2>{cta.intro && <p><Md text={cta.intro} /></p>}<div className="reference-actions"><Link className="reference-pill" href={cta.buttonUrl || "/start-a-project"}><Md text={cta.buttonLabel || "Start a project"} /></Link><BookCallLink /></div></div>
      </section>
      </>}
    </main>
    <SiteFooter />
    <ScrollScenes key={sceneKey} />
  </div>;
}
