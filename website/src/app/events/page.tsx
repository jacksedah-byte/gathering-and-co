import Link from "next/link";
import { SectionBanner, SectionGrid, SectionStats } from "../content-blocks";
import { getSections, section, SectionButton } from "../site-sections";
import PageFrame from "../page-frame";
import { cachedNow, getCollection, pageMetadata } from "../cms-data";
import { Md } from "../cms-render";
import EventListing from "../event-list";
import { allEventItems } from "../event-cards";
import { collectAlbums, PhotoAlbums } from "../photo-albums";

export function generateMetadata() {
  return pageMetadata("events", { title: "Events | The Gathering & Co.", description: "Upcoming and past gatherings from The Gathering & Co., with programmes, speakers and registration." });
}

export default async function EventsPage() {
  const [events, sections, galleries, experiences] = await Promise.all([getCollection("events"), getSections(), getCollection("galleries"), getCollection("experiences")]);
  const albums = collectAlbums({ galleries, events, experiences });
  const empty = section(sections, "events-empty");
  const now = await cachedNow();
  const items = allEventItems(events, now);
  return <PageFrame pageKey="events" section="Events" title={<>Rooms worth<br /><em>walking into.</em></>} description="Upcoming gatherings, convenings and experiences from The Gathering & Co., and a record of those already held." hideVisuals>
    <section className="cms-list-section">
      <div className="cms-section-heading"><p className="eyebrow">Events</p><h2>What&apos;s next, and what came before</h2></div>
      {items.length ? <EventListing events={items} filterable /> : <div className="cms-empty"><p><Md text={empty.intro} /></p><SectionButton s={empty} className="text-link" /></div>}
    </section>
    <section className="cms-list-section" id="photos">
      <div className="cms-section-heading"><p className="eyebrow">Gallery</p><h2>Photos from our gatherings</h2><Link className="text-link" href="/gallery">Open the gallery</Link></div>
      {albums.length ? <PhotoAlbums albums={albums} limit={6} /> : <div className="cms-empty"><p>Photos from the events we have hosted will appear here.</p></div>}
    </section>
    <SectionGrid s={section(sections, "events-formats")} />
    <SectionStats s={section(sections, "track-record")} note={<>{section(sections, "track-record").intro} <Link href="/experiences">Read about our work</Link>.</>} />
    <SectionBanner s={section(sections, "events-host")} />
  </PageFrame>;
}
