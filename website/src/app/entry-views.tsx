import Link from "next/link";
import { applicationsOpen } from "./opportunity-status";
import type { ReactNode } from "react";
import PageFrame from "./page-frame";
import { fileHref, mediaUrl, refList, str, strings, type MediaInfo, type PublicEntry } from "./cms-data";
import { CmsImage, eventDateParts, formatDate, formatEventWhen, initials, JsonLd, RichText, Md } from "./cms-render";
import GalleryGrid, { type GalleryPhoto } from "./gallery-grid";
import RegistrationPanel from "./registration-panel";
import WhatHappensNext, { EVENT_STEPS, EXTERNAL_EVENT_STEPS } from "./what-happens-next";
import AddToCalendar from "./add-to-calendar";
import { siteUrl } from "./site-url";
import { eventTypeClass, eventTypeLabel, eventTypeOf } from "./event-meta";

export type Bundle = { refs: Record<string, PublicEntry>; media: Record<string, MediaInfo> };

function mediaAlt(bundle: Bundle, reference: unknown) {
  return typeof reference === "string" ? bundle.media[reference]?.alt : undefined;
}

/* Shared blocks -------------------------------------------------------- */

export function Testimonials({ items, bundle, heading = "In their words" }: { items: PublicEntry[]; bundle: Bundle; heading?: string }) {
  if (!items.length) return null;
  return <section className="cms-testimonials" aria-label="Testimonials">
    <p className="eyebrow"><Md text={heading} /></p>
    <div className="cms-testimonial-grid">
      {items.map((item) => <figure className="cms-testimonial" key={item.id}>
        <blockquote>“{str(item.data.quote)}”</blockquote>
        <figcaption>
          {item.data.photo ? <CmsImage className="cms-testimonial-photo" media={bundle.media} reference={item.data.photo} alt="" /> : <span className="cms-testimonial-initials" aria-hidden="true">{initials(str(item.data.person) || item.title)}</span>}
          <span><b>{str(item.data.person) || item.title}</b>{[str(item.data.role), str(item.data.organisation)].filter(Boolean).join(", ")}</span>
        </figcaption>
      </figure>)}
    </div>
  </section>;
}

export function galleryPhotos(gallery: PublicEntry | undefined, bundle: Bundle): GalleryPhoto[] {
  if (!gallery || !Array.isArray(gallery.data.photos)) return [];
  return (gallery.data.photos as { image?: string; caption?: string; credit?: string; alt?: string }[])
    .map((photo): GalleryPhoto | null => {
      const info = photo.image ? bundle.media[photo.image] : undefined;
      if (!info?.url) return null;
      return {
        url: info.url,
        alt: photo.alt || info.alt || photo.caption || `Photo from ${gallery.title}`,
        caption: photo.caption,
        credit: photo.credit,
        focal: `${info.focalX ?? 50}% ${info.focalY ?? 50}%`,
        width: info.width,
        height: info.height,
      };
    })
    .filter((photo): photo is GalleryPhoto => Boolean(photo));
}

function GallerySection({ gallery, bundle }: { gallery?: PublicEntry; bundle: Bundle }) {
  const photos = galleryPhotos(gallery, bundle);
  if (!gallery || !photos.length) return null;
  return <section className="cms-gallery-section">
    <div className="cms-section-heading"><p className="eyebrow">Photo gallery</p><h2><Md text={gallery.title} /></h2>{gallery.slug && <Link className="text-link" href={`/gallery/${gallery.slug}`}>View the full gallery</Link>}</div>
    <GalleryGrid photos={photos.slice(0, 8)} />
  </section>;
}

/* Experiences ---------------------------------------------------------- */

export function ExperienceView({ entry, bundle }: { entry: PublicEntry; bundle: Bundle }) {
  const d = entry.data;
  const responsibilities = strings(d.responsibilities);
  const outcomes = strings(d.verifiedOutcomes);
  const gallery = refList(bundle, d.gallery)[0];
  return <>
    <div className="case-study-layout"><article><p className="eyebrow">Overview</p><p className="route-large-copy"><Md text={str(d.description)} /></p><RichText text={d.story} className="service-overview" /><div className="case-study-meta"><div><span>Our role</span><b><Md text={str(d.role)} /></b></div>{str(d.place) && <div><span>Location</span><b><Md text={str(d.place)} /></b></div>}{str(d.date) && <div><span>Dates</span><b><Md text={str(d.date)} /></b></div>}</div></article>{outcomes.length > 0 && <aside className="case-study-aside"><p className="eyebrow">In numbers</p><div className="case-study-figures">{outcomes.map((outcome) => <span key={outcome}><Md text={outcome} /></span>)}</div></aside>}</div>
    <div className="case-study-steps">
      {str(d.brief) && <section className="case-study-step"><p className="case-study-step-label"><span>01</span>The brief</p><div className="case-study-step-body">{str(d.brief).split(/\n\s*\n/).map((p, i) => <p key={i}><Md text={p} /></p>)}</div></section>}
      {responsibilities.length > 0 && <section className="case-study-step"><p className="case-study-step-label"><span>{str(d.brief) ? "02" : "01"}</span>What we did</p><ul className="case-study-did">{responsibilities.map((item) => <li key={item}><Md text={item} /></li>)}</ul></section>}
      {str(d.results) && <section className="case-study-step"><p className="case-study-step-label"><span>{String([str(d.brief), responsibilities.length].filter(Boolean).length + 1).padStart(2, "0")}</span>The results</p><div className="case-study-step-body"><RichText text={d.results} /></div></section>}
    </div>
    {str(d.quote) && <figure className="case-study-quote"><blockquote><p><Md text={str(d.quote)} /></p></blockquote>{str(d.quoteBy) && <figcaption><b><Md text={str(d.quoteBy)} /></b>{str(d.quoteRole) && <span><Md text={str(d.quoteRole)} /></span>}</figcaption>}</figure>}
    <EntryPhotos entry={entry} bundle={bundle} />
    <Testimonials items={refList(bundle, d.testimonials)} bundle={bundle} />
    <GallerySection gallery={gallery} bundle={bundle} />
    <div className="case-study-next"><Link className="text-link" href="/experiences">All work</Link><Link className="button button-dark" href="/start-a-project">Start a project</Link></div>
  </>;
}

/** Photos uploaded straight onto an experience or event in the CMS. */
function EntryPhotos({ entry, bundle }: { entry: PublicEntry; bundle: Bundle }) {
  const photos = entry.data.photoConsent === true ? galleryPhotos(entry, bundle) : [];
  if (!photos.length) return null;
  return <section className="cms-gallery-section" id="photos">
    <div className="cms-section-heading"><p className="eyebrow">Photos</p><h2>From the day</h2></div>
    <GalleryGrid photos={photos} />
    <p className="cms-muted cms-gallery-note">If you appear in a photo and would like it removed, <Link href="/contact">let us know</Link>.</p>
  </section>;
}

/* Services ------------------------------------------------------------- */

export function ServiceView({ entry, bundle }: { entry: PublicEntry; bundle: Bundle }) {
  const d = entry.data;
  const audiences = strings(d.audiences);
  const deliverables = strings(d.deliverables);
  const speaking = entry.slug === "moderation-and-speaking";
  return <>
    <div className="service-detail-layout"><section><p className="eyebrow">Overview</p><p className="route-large-copy"><Md text={str(d.lead)} /></p><RichText text={d.overview} className="service-overview" />
      {deliverables.length > 0 && <div className="detail-capabilities"><h2>What you receive</h2>{deliverables.map((item, index) => <div className="detail-capability" key={item}><span>{String(index + 1).padStart(2, "0")}</span><p>{item}</p></div>)}</div>}
      <div className="detail-capabilities"><h2>Capabilities</h2>{strings(d.scope).map((capability, index) => <div className="detail-capability" key={capability}><span>{String(index + 1).padStart(2, "0")}</span><p><Md text={capability} /></p></div>)}</div>
    </section><aside className="service-detail-aside">{d.image ? <CmsImage className="service-detail-image" media={bundle.media} reference={d.image} alt={mediaAlt(bundle, d.image) ?? ""} /> : null}
      {audiences.length > 0 && <><p className="eyebrow">Who it is for</p><ul className="service-audience-list">{audiences.map((item) => <li key={item}>{item}</li>)}</ul><div className="aside-rule"/></>}
      {str(d.formats) && <><p className="eyebrow">Typical formats</p><p><Md text={str(d.formats)} /></p><div className="aside-rule"/></>}
      <p className="eyebrow">How we work</p><p>{speaking ? "We read the brief, meet the organisers and speakers beforehand, prepare the questions or talk, then deliver on the day and share a short summary afterwards if you want one." : "We start with the objective and audience, shape the concept and programme, coordinate people and suppliers, deliver on the day and report on what the gathering achieved."}</p>
      <Link className="button button-dark" href="/start-a-project">{speaking ? "Book a speaker or moderator" : "Discuss this service"}</Link></aside></div>
    <Testimonials items={refList(bundle, d.testimonials)} bundle={bundle} />
    <div className="service-next"><span className="eyebrow">Related work</span><p>{speaking ? "See the stages our team has spoken on and moderated." : "See the conferences, forums and launches we have delivered."}</p><Link className="text-link" href={speaking ? "/experiences#speaking" : "/experiences"}>{speaking ? "Our team on stage" : "View our work"}</Link></div>
  </>;
}

/* Platforms ------------------------------------------------------------ */

export function PlatformView({ entry, bundle }: { entry: PublicEntry; bundle: Bundle }) {
  const d = entry.data;
  return <>
    <div className="service-detail-layout"><section><span className="route-status"><Md text={str(d.state)} /></span><p className="eyebrow"><Md text={str(d.theme)} /></p><p className="route-large-copy"><Md text={str(d.description)} /></p><RichText text={d.overview} className="service-overview" /><div className="detail-capabilities"><h2>Programme themes</h2>{strings(d.themes).map((theme, index) => <div className="detail-capability" key={theme}><span>{String(index + 1).padStart(2, "0")}</span><p><Md text={theme} /></p></div>)}</div></section><aside className="service-detail-aside">{d.image ? <CmsImage className="service-detail-image" media={bundle.media} reference={d.image} alt={mediaAlt(bundle, d.image) ?? ""} /> : null}{str(d.nextEdition) && <><p className="eyebrow">Next edition</p><p><Md text={str(d.nextEdition)} /></p><div className="aside-rule"/></>}{str(d.note) && <><p className="eyebrow">Status</p><p><Md text={str(d.note)} /></p><div className="aside-rule"/></>}<Link className="button button-dark" href="/partnerships">Partner on this platform</Link></aside></div>
    <div className="service-next"><Link className="text-link" href="/platforms">All platforms</Link></div>
  </>;
}

/* Insights ------------------------------------------------------------- */

export function readingMinutes(text: string) {
  return Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 220));
}

export function ArticleView({ entry, bundle }: { entry: PublicEntry; bundle: Bundle }) {
  const d = entry.data;
  const author = refList(bundle, d.author)[0];
  const tags = strings(d.tags);
  const url = `${siteUrl()}/insights/${entry.slug}`;
  const image = mediaUrl(bundle.media, d.coverImage);
  const published = typeof d.publishedOn === "string" && d.publishedOn ? d.publishedOn : entry.publishedAt ? new Date(entry.publishedAt).toISOString() : undefined;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: entry.title,
      description: str(d.excerpt) || str(d.seoDescription) || undefined,
      image: image ? [image] : undefined,
      datePublished: published,
      dateModified: new Date(entry.updatedAt).toISOString(),
      author: author ? { "@type": "Person", name: author.title } : { "@type": "Organization", name: "The Gathering & Co." },
      publisher: { "@type": "Organization", name: "The Gathering & Co.", url: siteUrl() },
      mainEntityOfPage: url,
      keywords: tags.length ? tags.join(", ") : undefined,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteUrl() },
        { "@type": "ListItem", position: 2, name: "Insights", item: `${siteUrl()}/insights` },
        { "@type": "ListItem", position: 3, name: entry.title, item: url },
      ],
    },
  ];
  return <article className="cms-article">
    <JsonLd data={jsonLd} />
    <header className="cms-article-meta">
      <span><Md text={str(d.category)} /></span>
      <span>{formatDate(d.publishedOn)}</span>
      <span>{readingMinutes(str(d.body))} min read</span>
      {author && <span>By <Md text={author.title} /></span>}
    </header>
    {d.coverImage ? <CmsImage className="cms-article-cover" media={bundle.media} reference={d.coverImage} alt={mediaAlt(bundle, d.coverImage) ?? ""} priority /> : null}
    <RichText text={d.body} className="cms-article-body" />
    {tags.length > 0 && <p className="cms-tags">{tags.map((tag) => <span key={tag}>#{tag}</span>)}</p>}
    {author && <aside className="cms-author">{author.data.photo ? <CmsImage className="cms-author-photo" media={bundle.media} reference={author.data.photo} alt="" /> : <span className="cms-testimonial-initials" aria-hidden="true">{initials(author.title)}</span>}<div><b><Md text={author.title} /></b><span><Md text={str(author.data.role)} /></span></div></aside>}
    <div className="service-next"><Link className="text-link" href="/insights">All insights</Link><Link className="button button-dark" href="/contact">Share a thought with us</Link></div>
  </article>;
}

/* Events --------------------------------------------------------------- */

export function eventState(data: Record<string, unknown>, now: number) {
  const status = str(data.eventStatus);
  if (status === "Cancelled") return "Cancelled";
  if (status === "Postponed") return "Postponed";
  const end = typeof data.endsAt === "number" ? data.endsAt : typeof data.startsAt === "number" ? data.startsAt + 3 * 3600_000 : 0;
  return end && end < now ? "Past" : "Upcoming";
}

export function EventView({ entry, bundle, preview, now }: { entry: PublicEntry; bundle: Bundle; preview?: boolean; now: number }) {
  const d = entry.data;
  const speakers = refList(bundle, d.speakers);
  const programme = Array.isArray(d.programme) ? (d.programme as { time?: string; title?: string; details?: string }[]) : [];
  const gallery = refList(bundle, d.gallery)[0];
  const where = [str(d.venue), str(d.city)].filter(Boolean).join(", ");
  const state = eventState(d, now);
  const registration = str(d.registration);
  const parts = eventDateParts(d.startsAt);
  const eventType = eventTypeOf(d.eventType);
  const host = str(d.host).trim();
  const badgeSetting = str(d.eventBadge);
  const manualBadge = ["Sold out", "Few seats left", "Registration closed"].includes(badgeSetting) ? badgeSetting : "";
  const closesAt = typeof d.registrationClosesAt === "number" ? d.registrationClosesAt : 0;
  const upcomingBadge = state === "Upcoming" ? (manualBadge || (registration === "On this site" && closesAt && closesAt < now ? "Registration closed" : "")) : "";
  const hostLabel = eventType === "Partner" ? "Partner" : eventType === "Client" ? "Client" : eventType === "Community" ? "Community" : "Host";
  const mapLink = /^https:\/\//.test(str(d.venueMapLink)) ? str(d.venueMapLink) : "";
  const visiting: [string, string][] = [
    ["Directions", str(d.venueDirections)], ["Parking", str(d.venueParking)], ["Accessibility", str(d.venueAccessibility)],
    ["Dress code", str(d.dressCode)], ["On the day", str(d.dayContact)],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]));
  const sponsors = str(d.sponsors);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: entry.title,
    description: str(d.summary),
    startDate: typeof d.startsAt === "number" ? new Date(d.startsAt).toISOString() : undefined,
    endDate: typeof d.endsAt === "number" ? new Date(d.endsAt).toISOString() : undefined,
    eventStatus: `https://schema.org/Event${state === "Cancelled" ? "Cancelled" : state === "Postponed" ? "Postponed" : "Scheduled"}`,
    eventAttendanceMode: `https://schema.org/${str(d.format) === "Online" ? "Online" : str(d.format) === "Hybrid" ? "Mixed" : "Offline"}EventAttendanceMode`,
    location: where ? { "@type": "Place", name: str(d.venue) || str(d.city), address: where } : undefined,
    image: mediaUrl(bundle.media, d.coverImage),
    organizer: { "@type": "Organization", name: "The Gathering & Co." },
  };
  return <>
    {!preview && <JsonLd data={jsonLd} />}
    <div className="cms-event-layout">
      <article>
        <div className="cms-event-facts">
          <div className="cms-event-date" aria-hidden="true"><b><Md text={parts.day} /></b><span><Md text={parts.month} /> <Md text={parts.year} /></span></div>
          <dl>
            <div><dt>When</dt><dd>{formatEventWhen(d.startsAt, d.endsAt)} <small>Nairobi time</small></dd></div>
            {where && <div><dt>Where</dt><dd><Md text={where} /></dd></div>}
            <div><dt>Format</dt><dd><Md text={str(d.format)} /></dd></div>
            <div><dt>Event</dt><dd><span className={`event-type-pill event-type-${eventTypeClass(eventType)}`}><Md text={eventTypeLabel(eventType)} /></span></dd></div>
            {host && <div><dt>{hostLabel}</dt><dd><Md text={host} /></dd></div>}
            {(state !== "Upcoming" || upcomingBadge) && <div><dt>Status</dt><dd><span className={state !== "Upcoming" ? `cms-badge cms-badge-${state.toLowerCase()}` : `cms-badge cms-badge-${upcomingBadge === "Sold out" ? "soldout" : upcomingBadge === "Few seats left" ? "few" : "closed"}`}><Md text={state !== "Upcoming" ? state : upcomingBadge} /></span></dd></div>}
          </dl>
        </div>
        <p className="route-large-copy"><Md text={str(d.summary)} /></p>
        <RichText text={d.description} />
        {(visiting.length > 0 || mapLink) && <section className="cms-event-visiting">
          <h2>Venue &amp; visiting</h2>
          <dl className="cms-plain-facts">
            {visiting.map(([label, value]) => <div key={label}><dt>{label}</dt><dd><Md text={value} /></dd></div>)}
          </dl>
          {mapLink && <a className="button button-dark" href={mapLink} target="_blank" rel="noopener noreferrer">Open map</a>}
        </section>}
        {sponsors && <div className="cms-event-sponsors"><p className="eyebrow">Hosts &amp; sponsors</p><p><Md text={sponsors} /></p></div>}
        {programme.length > 0 && <section className="cms-programme"><h2>Programme</h2><ol>{programme.map((row, index) => <li key={index}><span><Md text={row.time} /></span><div><b><Md text={row.title} /></b>{row.details && <p><Md text={row.details} /></p>}</div></li>)}</ol></section>}
        {speakers.length > 0 && <section className="cms-speakers"><h2>Speakers</h2><div className="cms-speaker-grid">{speakers.map((speaker) => <article key={speaker.id} className="cms-speaker">{speaker.data.photo ? <CmsImage className="cms-speaker-photo" media={bundle.media} reference={speaker.data.photo} alt={`Portrait of ${speaker.title}`} /> : <span className="cms-speaker-initials" aria-hidden="true">{initials(speaker.title)}</span>}<h3><Md text={speaker.title} /></h3><p className="cms-speaker-role">{[str(speaker.data.role), str(speaker.data.organisation)].filter(Boolean).join(", ")}</p>{str(speaker.data.bio) && <p><Md text={str(speaker.data.bio)} /></p>}{str(speaker.data.linkedin) && <a className="text-link" href={str(speaker.data.linkedin)} target="_blank" rel="noopener noreferrer">LinkedIn</a>}</article>)}</div></section>}
      </article>
      <aside className="cms-event-aside" id="register">
        {state !== "Past" && typeof d.startsAt === "number" && <AddToCalendar title={entry.title} startsAt={d.startsAt} endsAt={typeof d.endsAt === "number" ? d.endsAt : undefined} location={where} details={str(d.summary)} url={`${siteUrl()}/events/${entry.slug}`} />}
        {state === "Past" ? <div className="cms-register-card"><p className="eyebrow">This event has taken place</p><p>Thank you to everyone who came.</p>{gallery && <Link className="button button-dark" href={`/gallery/${gallery.slug}`}>See the photos</Link>}</div>
          : registration === "On this site" ? <RegistrationPanel eventId={entry.id} preview={preview} tickets={eventTicketOptions(d.tickets)} paymentInstructions={str(d.paymentInstructions)} paymentLink={/^https:\/\//.test(str(d.paymentLink)) ? str(d.paymentLink) : ""} joiningLink={str(d.joiningLink)} joiningPasscode={str(d.joiningPasscode)} />
            : registration === "External link" && str(d.registrationUrl) ? <div className="cms-register-card"><p className="eyebrow">Registration</p><p>Registration is handled on an external site.</p><a className="button button-dark" href={str(d.registrationUrl)} target="_blank" rel="noopener noreferrer">Register</a></div>
              : <div className="cms-register-card"><p className="eyebrow">Interested?</p><p>Get in touch to find out more about taking part.</p><Link className="button button-dark" href="/contact">Contact us</Link></div>}
        {state !== "Past" && registration === "On this site" && <WhatHappensNext compact title="What happens after you register" steps={EVENT_STEPS} />}
        {state !== "Past" && registration === "External link" && <WhatHappensNext compact title="What happens next" steps={EXTERNAL_EVENT_STEPS} />}
      </aside>
    </div>
    <EntryPhotos entry={entry} bundle={bundle} />
    <GallerySection gallery={gallery} bundle={bundle} />
    {(state === "Past" && (str(d.recapOutcome) || str(d.recapText) || str(d.recapVideoUrl) || d.recapGallery)) && <section className="cms-event-recap">
      <h2>How it went</h2>
      {str(d.recapOutcome) && <p className="route-large-copy"><Md text={str(d.recapOutcome)} /></p>}
      <dl className="cms-plain-facts">
        {str(d.recapAttendance) && <div><dt>Attendance</dt><dd><Md text={str(d.recapAttendance)} /></dd></div>}
        {str(d.recapCountries) && <div><dt>Countries</dt><dd><Md text={str(d.recapCountries)} /></dd></div>}
      </dl>
      {str(d.recapText) && <RichText text={str(d.recapText)} />}
      <div className="cms-inline-actions">
        {str(d.recapVideoUrl) && <a className="button button-dark" href={str(d.recapVideoUrl)} target="_blank" rel="noopener noreferrer">Watch the recap</a>}
        {Boolean(d.recapGallery) && refList(bundle, [d.recapGallery]).map((g) => <Link key={g.id} className="button button-dark" href={`/gallery/${g.slug}`}>See the photos</Link>)}
      </div>
    </section>}
    {Array.isArray(d.relatedEvents) && d.relatedEvents.length > 0 && <section className="cms-related-events">
      <h2>Related events</h2>
      <div className="cms-event-list">{refList(bundle, d.relatedEvents).map((related) => <Link key={related.id} className="cms-event-row" href={`/events/${related.slug}`}><span className="cms-event-row-copy"><h3><Md text={related.title} /></h3><span className="cms-event-row-summary"><Md text={str(related.data.summary)} /></span></span></Link>)}</div>
    </section>}
    <div className="service-next"><Link className="text-link" href="/events">All events</Link></div>
  </>;
}

/* Galleries ------------------------------------------------------------ */

export function GalleryView({ entry, bundle }: { entry: PublicEntry; bundle: Bundle }) {
  const photos = galleryPhotos(entry, bundle);
  return <>
    <div className="cms-gallery-intro">{str(entry.data.description) && <p className="route-large-copy"><Md text={str(entry.data.description)} /></p>}<p className="cms-muted">{[formatDate(entry.data.date), str(entry.data.location), `${photos.length} photos`].filter(Boolean).join(" · ")}</p></div>
    {photos.length ? <GalleryGrid photos={photos} /> : <p className="route-empty">Photos will appear here soon.</p>}
    <p className="cms-muted cms-gallery-note">If you appear in a photo and would like it removed, <Link href="/contact">let us know</Link>.</p>
    <div className="service-next"><Link className="text-link" href="/gallery">All galleries</Link></div>
  </>;
}

/* Press ---------------------------------------------------------------- */

export function PressView({ entry, bundle }: { entry: PublicEntry; bundle: Bundle }) {
  const d = entry.data;
  return <article className="cms-article">
    <header className="cms-article-meta"><span><Md text={str(d.kind)} /></span><span>{formatDate(d.date)}</span>{str(d.outlet) && <span><Md text={str(d.outlet)} /></span>}</header>
    {d.coverImage ? <CmsImage className="cms-article-cover" media={bundle.media} reference={d.coverImage} alt={mediaAlt(bundle, d.coverImage) ?? ""} /> : null}
    <p className="route-large-copy"><Md text={str(d.excerpt)} /></p>
    <RichText text={d.body} className="cms-article-body" />
    {str(d.url) && <p><a className="button button-dark" href={str(d.url)} target="_blank" rel="noopener noreferrer">Read the article</a></p>}
    <div className="service-next"><Link className="text-link" href="/press">Press</Link><Link className="button button-dark" href="/contact">Media enquiries</Link></div>
  </article>;
}

/* Opportunities -------------------------------------------------------- */

export function OpportunityView({ entry, bundle, now }: { entry: PublicEntry; bundle: Bundle; now: number }) {
  const d = entry.data;
  const deadline = str(d.deadline);
  const closed = !applicationsOpen(d, now);
  return <div className="cms-event-layout">
    <article>
      <p className="route-large-copy"><Md text={str(d.summary)} /></p>
      <RichText text={d.description} />
    </article>
    <aside className="cms-event-aside">
      <div className="cms-register-card">
        <dl className="cms-plain-facts">
          <div><dt>Type</dt><dd><Md text={str(d.kind)} /></dd></div>
          {str(d.location) && <div><dt>Location</dt><dd><Md text={str(d.location)} /></dd></div>}
          {str(d.commitment) && <div><dt>Commitment</dt><dd><Md text={str(d.commitment)} /></dd></div>}
          {deadline && <div><dt>Apply by</dt><dd>{formatDate(deadline)}</dd></div>}
        </dl>
        <p><Link className="text-link" href={`/opportunities/${entry.slug}/document`}>Role description (save as PDF)</Link></p>
        {isUploadedFile(d.document) && <p><a className="text-link" href={fileHref(bundle.media, d.document)} target="_blank" rel="noopener noreferrer">Download the attached document</a></p>}
        {closed ? <p className="cms-muted">Applications for this opportunity have closed.</p> : <Link className="button button-dark" href={`/opportunities/${entry.slug}/apply`}>Apply now</Link>}
      </div>
    </aside>
  </div>;
}

function eventTicketOptions(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === "object")
    .map((row) => ({ title: str(row.title).trim(), price: str(row.price).trim(), details: str(row.details).trim() }))
    .filter((row) => row.title);
}

/** True for a file uploaded in the CMS, as opposed to the built-in PDFs. */
function isUploadedFile(value: unknown) {
  return typeof value === "string" && value.startsWith("convex-media:");
}

/* Preview and shared page shell ---------------------------------------- */

const SECTION_FOR: Record<string, { section: string; variant?: "forest" | "terracotta" | "paper" }> = {
  experiences: { section: "Experience", variant: "forest" },
  services: { section: "What We Do · Service" },
  platforms: { section: "Our Platforms · Concept", variant: "terracotta" },
  insights: { section: "Insights" },
  events: { section: "Events" },
  galleries: { section: "Gallery" },
  press: { section: "Press" },
  opportunities: { section: "Work With Us" },
};

export function heroFor(entry: PublicEntry, bundle: Bundle) {
  const reference = entry.data.coverImage ?? entry.data.image;
  const firstPhoto = Array.isArray(entry.data.photos) ? (entry.data.photos as { image?: string }[])[0]?.image : undefined;
  const url = mediaUrl(bundle.media, reference) ?? mediaUrl(bundle.media, firstPhoto);
  return { heroImage: url, heroImageAlt: mediaAlt(bundle, reference ?? firstPhoto) };
}

export function leadFor(entry: PublicEntry) {
  const d = entry.data;
  return str(d.lead) || str(d.summary) || str(d.excerpt) || str(d.description) || str(d.shortBio) || "";
}

/** Renders any collection item as its public page (used by draft previews). */
export function EntryPage({ entry, bundle, notice, now }: { entry: PublicEntry; bundle: Bundle; notice?: ReactNode; now: number }) {
  const config = SECTION_FOR[entry.collection] ?? { section: entry.collection };
  const view = (() => {
    switch (entry.collection) {
      case "experiences": return <ExperienceView entry={entry} bundle={bundle} />;
      case "services": return <ServiceView entry={entry} bundle={bundle} />;
      case "platforms": return <PlatformView entry={entry} bundle={bundle} />;
      case "insights": return <ArticleView entry={entry} bundle={bundle} />;
      case "events": return <EventView entry={entry} bundle={bundle} preview now={now} />;
      case "galleries": return <GalleryView entry={entry} bundle={bundle} />;
      case "press": return <PressView entry={entry} bundle={bundle} />;
      case "opportunities": return <OpportunityView entry={entry} bundle={bundle} now={now} />;
      default: return <section className="cms-generic-preview"><RichText text={leadFor(entry)} /></section>;
    }
  })();
  return <PageFrame pageKey={`preview/${entry.collection}`} section={config.section} variant={config.variant} title={<><Md text={entry.title} /><em>.</em></>} description={leadFor(entry)} hideVisuals notice={notice} {...heroFor(entry, bundle)}>
    {view}
  </PageFrame>;
}
