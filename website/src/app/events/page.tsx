import Link from "next/link";
import { SectionBanner, SectionGrid, SectionStats } from "../content-blocks";
import { getSections, section, SectionButton } from "../site-sections";
import PageFrame from "../page-frame";
import { cachedNow, getCollection, pageMetadata, str, type ContentBundle, type PublicEntry } from "../cms-data";
import { CmsImage, eventDateParts, formatEventWhen, Md } from "../cms-render";
import { eventState } from "../entry-views";
import { collectAlbums, PhotoAlbums } from "../photo-albums";

export function generateMetadata() {
  return pageMetadata("events", { title: "Events | The Gathering & Co.", description: "Upcoming and past gatherings from The Gathering & Co., with programmes, speakers and registration." });
}

function EventRow({ event, bundle, now }: { event: PublicEntry; bundle: ContentBundle; now: number }) {
  const parts = eventDateParts(event.data.startsAt);
  const state = eventState(event.data, now);
  const where = [str(event.data.venue), str(event.data.city)].filter(Boolean).join(", ") || str(event.data.format);
  return <Link className="cms-event-row" href={`/events/${event.slug}`}>
    <span className="cms-event-date"><b><Md text={parts.day} /></b><span><Md text={parts.month} /> <Md text={parts.year} /></span></span>
    <span className="cms-event-row-copy">
      <span className="cms-event-row-meta">{formatEventWhen(event.data.startsAt, event.data.endsAt)}{where && ` · ${where}`}</span>
      <h3><Md text={event.title} /></h3>
      <span className="cms-event-row-summary"><Md text={str(event.data.summary)} /></span>
      <span className="cms-event-row-tags">{state !== "Upcoming" && state !== "Past" && <span className={`cms-badge cms-badge-${state.toLowerCase()}`}><Md text={state} /></span>}{state === "Upcoming" && str(event.data.registration) !== "None" && <span className="cms-badge cms-badge-open">Registration open</span>}</span>
    </span>
    <span className={`cms-event-action${state === "Upcoming" && str(event.data.registration) !== "None" ? "" : " cms-event-action-quiet"}`} aria-hidden="true">{state === "Upcoming" && str(event.data.registration) !== "None" ? "Register" : state === "Past" ? "See the event" : "Details"}</span>
    {event.data.coverImage ? <CmsImage className="cms-event-row-image" media={bundle.media} reference={event.data.coverImage} alt="" /> : <span className="cms-event-row-image cms-card-image-empty" aria-hidden="true">◷</span>}
  </Link>;
}

export default async function EventsPage() {
  const [events, sections, galleries, experiences] = await Promise.all([getCollection("events"), getSections(), getCollection("galleries"), getCollection("experiences")]);
  const albums = collectAlbums({ galleries, events, experiences });
  const empty = section(sections, "events-empty");
  const now = await cachedNow();
  const upcoming = events.items.filter((event) => eventState(event.data, now) !== "Past").sort((a, b) => Number(a.data.startsAt ?? 0) - Number(b.data.startsAt ?? 0));
  const past = events.items.filter((event) => eventState(event.data, now) === "Past");
  return <PageFrame pageKey="events" section="Events" title={<>Rooms worth<br /><em>walking into.</em></>} description="Upcoming gatherings, convenings and experiences from The Gathering & Co., and a record of those already held." hideVisuals>
    <section className="cms-list-section">
      <div className="cms-section-heading"><p className="eyebrow">Upcoming</p><h2>What&apos;s next</h2></div>
      {upcoming.length ? <div className="cms-event-list">{upcoming.map((event) => <EventRow key={event.id} event={event} bundle={events} now={now} />)}</div> : <div className="cms-empty"><p><Md text={empty.intro} /></p><SectionButton s={empty} className="text-link" /></div>}
    </section>
    {past.length > 0 && <section className="cms-list-section">
      <div className="cms-section-heading"><p className="eyebrow">Past</p><h2>Already gathered</h2></div>
      <div className="cms-event-list cms-event-list-past">{past.map((event) => <EventRow key={event.id} event={event} bundle={events} now={now} />)}</div>
    </section>}
    <section className="cms-list-section" id="photos">
      <div className="cms-section-heading"><p className="eyebrow">Gallery</p><h2>Photos from our gatherings</h2><Link className="text-link" href="/gallery">Open the gallery</Link></div>
      {albums.length ? <PhotoAlbums albums={albums} limit={6} /> : <div className="cms-empty"><p>Photos from the events we have hosted will appear here.</p></div>}
    </section>
    <SectionGrid s={section(sections, "events-formats")} />
    <SectionStats s={section(sections, "track-record")} note={<>{section(sections, "track-record").intro} <Link href="/experiences">Read about our work</Link>.</>} />
    <SectionBanner s={section(sections, "events-host")} />
  </PageFrame>;
}
