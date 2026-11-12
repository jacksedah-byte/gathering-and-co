import Link from "next/link";
import { InfoGrid, StatsBand, TRACK_RECORD } from "../content-blocks";
import PageFrame from "../page-frame";
import { cachedNow, getCollection, pageMetadata, str, type ContentBundle, type PublicEntry } from "../cms-data";
import { CmsImage, eventDateParts, formatEventWhen } from "../cms-render";
import { eventState } from "../entry-views";

export function generateMetadata() {
  return pageMetadata("events", { title: "Events | The Gathering & Co.", description: "Upcoming and past gatherings from The Gathering & Co., with programmes, speakers and registration." });
}

function EventRow({ event, bundle, now }: { event: PublicEntry; bundle: ContentBundle; now: number }) {
  const parts = eventDateParts(event.data.startsAt);
  const state = eventState(event.data, now);
  const where = [str(event.data.venue), str(event.data.city)].filter(Boolean).join(", ") || str(event.data.format);
  return <Link className="cms-event-row" href={`/events/${event.slug}`}>
    <span className="cms-event-date"><b>{parts.day}</b><span>{parts.month} {parts.year}</span></span>
    <span className="cms-event-row-copy">
      <span className="cms-event-row-meta">{formatEventWhen(event.data.startsAt, event.data.endsAt)}{where && ` · ${where}`}</span>
      <h3>{event.title}</h3>
      <span className="cms-event-row-summary">{str(event.data.summary)}</span>
      <span className="cms-event-row-tags">{state !== "Upcoming" && state !== "Past" && <span className={`cms-badge cms-badge-${state.toLowerCase()}`}>{state}</span>}{state === "Upcoming" && str(event.data.registration) !== "None" && <span className="cms-badge cms-badge-open">Registration open</span>}</span>
    </span>
    {event.data.coverImage ? <CmsImage className="cms-event-row-image" media={bundle.media} reference={event.data.coverImage} alt="" /> : <span className="cms-event-row-image cms-card-image-empty" aria-hidden="true">◷</span>}
  </Link>;
}

export default async function EventsPage() {
  const events = await getCollection("events");
  const now = await cachedNow();
  const upcoming = events.items.filter((event) => eventState(event.data, now) !== "Past").sort((a, b) => Number(a.data.startsAt ?? 0) - Number(b.data.startsAt ?? 0));
  const past = events.items.filter((event) => eventState(event.data, now) === "Past");
  return <PageFrame pageKey="events" section="Events" title={<>Rooms worth<br /><em>walking into.</em></>} description="Upcoming gatherings, convenings and experiences from The Gathering & Co., and a record of those already held." hideVisuals>
    <section className="cms-list-section">
      <div className="cms-section-heading"><p className="eyebrow">Upcoming</p><h2>What&apos;s next</h2></div>
      {upcoming.length ? <div className="cms-event-list">{upcoming.map((event) => <EventRow key={event.id} event={event} bundle={events} now={now} />)}</div> : <div className="cms-empty"><p>Our next public gatherings are being planned, including the first edition of The Gathering Summit. Join the newsletter to hear about dates and registration first.</p><Link className="text-link" href="#newsletter">Join the newsletter <span aria-hidden="true">↓</span></Link></div>}
    </section>
    {past.length > 0 && <section className="cms-list-section">
      <div className="cms-section-heading"><p className="eyebrow">Past</p><h2>Already gathered</h2></div>
      <div className="cms-event-list cms-event-list-past">{past.map((event) => <EventRow key={event.id} event={event} bundle={events} now={now} />)}</div>
    </section>}
    <InfoGrid eyebrow="What we create" title={<>Gatherings for every<br /><em>kind of purpose.</em></>} intro="Public events of our own and private events for our clients. Whatever the format, each one starts with a clear reason to gather." items={[
      { icon: "users", title: "Conferences and summits", text: "Multi-session programmes that bring institutions, experts and audiences together around important subjects." },
      { icon: "building", title: "Policy dialogues and forums", text: "Focused conversations between decision-makers, practitioners and the communities affected." },
      { icon: "megaphone", title: "Launches and activations", text: "Product, brand and book launches that make an entrance and get people talking." },
      { icon: "bulb", title: "Ideas events", text: "Talks and storytelling nights, like TEDx and FuckUp Nights formats, that spark new thinking." },
      { icon: "ticket", title: "Corporate experiences", text: "Client evenings, retreats and staff events that strengthen relationships and culture." },
      { icon: "heart", title: "Community gatherings", text: "Youth, cultural and community events that give people a platform and a place to connect." },
    ]} />
    <StatsBand eyebrow="Already gathered" title="Recent gatherings we have hosted and supported." stats={TRACK_RECORD} note={<>Read about the <Link href="/experiences">Generation Mental Health Conference, TEDxRiaraUniversity, the Gor Mahia Book Launch and the Africa Childcare Forum 2026</Link>.</>} />
    <section className="route-banner"><p className="eyebrow">Host with us</p><h2>Have a gathering<br />in <em>mind?</em></h2><p>Planning a conference, launch, forum or celebration? Tell us what needs to happen because people came together, and we will help you make it happen.</p><Link className="button button-light" href="/start-a-project">Start a project <span aria-hidden="true">↗</span></Link></section>
  </PageFrame>;
}
