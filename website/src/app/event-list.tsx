"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { EVENT_TYPES } from "../../convex/collections";
import { isConvexConfigured } from "./cms-runtime-provider";
import { Md } from "./cms-render";
import type { EventCardItem } from "./event-cards";
import { eventHostLine, eventTypeClass, eventTypeLabel, type EventType } from "./event-meta";

type Filter = "All" | EventType;
type Counts = Record<string, { confirmed: number; waitlist: number; remaining: number | null }>;

function EventCard({ event, counts, now }: { event: EventCardItem; counts?: Counts; now: number }) {
  const badge = eventTypeLabel(event.eventType);
  const host = eventHostLine(event.host);
  let statusBadge = "";
  if (event.state === "Upcoming") {
    if (event.badge) statusBadge = event.badge;
    else if (event.registration === "On this site") {
      const remaining = counts?.[event.id]?.remaining;
      if (remaining === 0) statusBadge = "Sold out";
      else if (remaining !== null && remaining !== undefined && remaining > 0 && remaining <= 10) statusBadge = "Few seats left";
      else if (event.closesAt && event.closesAt < now) statusBadge = "Registration closed";
    }
  }
  const badgeClass = statusBadge === "Sold out" ? "soldout" : statusBadge === "Few seats left" ? "few" : "closed";
  const action = event.register && !statusBadge ? "Register" : event.state === "Past" ? "View event" : "Event details";
  return <article className="event-card">
    <Link className="event-card-link" href={`/events/${event.slug}`}>
      <div className={`event-card-media${event.image ? "" : " event-card-media-fallback"}`}>
        {event.image
          ? <>
              {/* Event cover images are uploaded to the CMS and served from Convex storage. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={event.image} alt="" loading="lazy" decoding="async" />
              <span className="event-card-date"><b><Md text={event.day} /></b><span><Md text={event.month} /></span></span>
            </>
          : <span className="event-card-date event-card-date-large"><b><Md text={event.day} /></b><span><Md text={event.monthYear} /></span></span>}
        <span className={`event-type-badge event-type-${eventTypeClass(event.eventType)}`}><Md text={badge} /></span>
      </div>
      <div className="event-card-body">
        <p className="event-card-meta">{event.when}{event.where && ` · ${event.where}`}</p>
        <h3><Md text={event.title} /></h3>
        {event.summary && <p className="event-card-summary"><Md text={event.summary} /></p>}
        {host && <p className="event-card-host"><Md text={host} /></p>}
        <div className="event-card-foot">
          {event.state !== "Upcoming"
            ? <span className={`cms-badge cms-badge-${event.state.toLowerCase()}`}><Md text={event.state} /></span>
            : statusBadge
              ? <span className={`cms-badge cms-badge-${badgeClass}`}><Md text={statusBadge} /></span>
              : event.register
                ? <span className="cms-badge cms-badge-open">Registration open</span>
                : <span />}
          <span className={`event-card-action${event.register ? "" : " event-card-action-quiet"}`} aria-hidden="true">{action} <span>→</span></span>
        </div>
      </div>
    </Link>
  </article>;
}

/** The shared upcoming-events grid. The Events page adds type filters; the homepage shows every event. */
export default function EventListing({ events, filterable = false }: { events: EventCardItem[]; filterable?: boolean }) {
  const [filter, setFilter] = useState<Filter>("All");
  const [city, setCity] = useState("All");
  const [format, setFormat] = useState("All");
  const [when, setWhen] = useState<"Upcoming" | "Past">("Upcoming");
  const counts = useQuery(api.events.publicCounts, isConvexConfigured ? {} : "skip") as Counts | undefined;
  const [now, setNow] = useState(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setNow(Date.now()));
    return () => cancelAnimationFrame(frame);
  }, []);
  const present = EVENT_TYPES.filter((type) => events.some((event) => event.eventType === type));
  const cities = [...new Set(events.map((event) => event.city).filter(Boolean))].sort();
  const formats = [...new Set(events.map((event) => event.format).filter(Boolean))].sort();
  const hasPast = events.some((event) => event.state === "Past");
  const hasUpcoming = events.some((event) => event.state !== "Past");
  const period = hasPast && hasUpcoming ? when : hasPast && !hasUpcoming ? "Past" : "Upcoming";
  const inPeriod = events.filter((event) => (period === "Past" ? event.state === "Past" : event.state !== "Past"));
  const visible = filterable
    ? inPeriod.filter((event) => (filter === "All" || event.eventType === filter) && (city === "All" || event.city === city) && (format === "All" || event.format === format))
    : events;
  const filtering = filter !== "All" || city !== "All" || format !== "All";

  return <div className="event-listing">
    {filterable && events.length > 0 && <>
      {hasPast && hasUpcoming && <div className="event-filter-row" role="group" aria-label="Show upcoming or past events">
        {(["Upcoming", "Past"] as const).map((value) => <button key={value} type="button" className="event-filter" aria-pressed={period === value} onClick={() => setWhen(value)}>
          {value === "Upcoming" ? "Upcoming" : "Past"}
        </button>)}
      </div>}
      <div className="event-filter-row" role="group" aria-label="Filter events by type">
        {(["All", ...present] as Filter[]).map((type) => <button key={type} type="button" className="event-filter" aria-pressed={filter === type} onClick={() => setFilter(type)}>
          {type === "All" ? "All types" : type}
          <span>{type === "All" ? inPeriod.length : inPeriod.filter((event) => event.eventType === type).length}</span>
        </button>)}
      </div>
      {(cities.length > 0 || formats.length > 0) && <div className="event-filter-selects">
        {cities.length > 0 && <label>City<select aria-label="Filter events by city" value={city} onChange={(event) => setCity(event.target.value)}><option value="All">All cities</option>{cities.map((value) => <option key={value}>{value}</option>)}</select></label>}
        {formats.length > 0 && <label>Format<select aria-label="Filter events by format" value={format} onChange={(event) => setFormat(event.target.value)}><option value="All">All formats</option>{formats.map((value) => <option key={value}>{value}</option>)}</select></label>}
      </div>}
    </>}
    {filterable && events.length > 0 && <p className="event-listing-status" aria-live="polite">
      Showing {visible.length} of {inPeriod.length} {period === "Past" ? "past" : "upcoming"} {(period === "Past" ? inPeriod.length : inPeriod.length) === 1 ? "event" : "events"}{filter !== "All" ? ` · ${filter}` : ""}{city !== "All" ? ` · ${city}` : ""}{format !== "All" ? ` · ${format}` : ""}
    </p>}
    {visible.length > 0 && <div className="event-grid">
      {visible.map((event) => <EventCard key={event.slug} event={event} counts={counts} now={now} />)}
    </div>}
    {filterable && visible.length === 0 && events.length > 0 && <div className="cms-empty"><p>No events match these filters.</p>{filtering && <button type="button" className="text-link" onClick={() => { setFilter("All"); setCity("All"); setFormat("All"); }}>Clear filters</button>}</div>}
  </div>;
}
