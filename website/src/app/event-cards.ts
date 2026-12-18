import type { ContentBundle, PublicEntry } from "./cms-data";
import { mediaUrl, str } from "./cms-data";
import { eventDateParts, formatEventWhen } from "./cms-render";
import { eventState } from "./entry-views";
import { eventTypeOf } from "./event-meta";

export type EventCardItem = {
  id: string;
  slug: string;
  title: string;
  day: string;
  month: string;
  monthYear: string;
  startISO: string;
  when: string;
  where: string;
  city: string;
  format: string;
  summary: string;
  eventType: string;
  host: string;
  state: string;
  registration: string;
  register: boolean;
  /** A badge typed in the CMS: Sold out, Few seats left or Registration closed. */
  badge: string;
  /** When registration closes, in milliseconds. Zero if not set. */
  closesAt: number;
  image?: string;
};

export function eventCardItem(event: PublicEntry, bundle: Pick<ContentBundle, "media">, now: number): EventCardItem {
  const parts = eventDateParts(event.data.startsAt);
  const state = eventState(event.data, now);
  const registration = str(event.data.registration);
  const where = [str(event.data.venue), str(event.data.city)].filter(Boolean).join(", ");
  const image = mediaUrl(bundle.media, event.data.coverImage);
  const badgeSetting = str(event.data.eventBadge);
  const badge = ["Sold out", "Few seats left", "Registration closed"].includes(badgeSetting) ? badgeSetting : "";
  const closesAt = typeof event.data.registrationClosesAt === "number" ? event.data.registrationClosesAt : 0;
  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    day: String(parts.day ?? ""),
    month: String(parts.month ?? ""),
    monthYear: [parts.month, parts.year].filter(Boolean).join(" "),
    startISO: typeof event.data.startsAt === "number" ? new Date(event.data.startsAt).toISOString() : "",
    when: formatEventWhen(event.data.startsAt, event.data.endsAt),
    where: where || str(event.data.format),
    city: str(event.data.city),
    format: str(event.data.format),
    summary: str(event.data.summary),
    eventType: eventTypeOf(event.data.eventType),
    host: str(event.data.host),
    state,
    registration,
    register: state === "Upcoming" && registration !== "None",
    badge,
    closesAt,
    ...(image ? { image } : {}),
  };
}

/** Every event, upcoming first (soonest first), then past events (most recent first). */
export function allEventItems(events: ContentBundle, now: number) {
  const upcoming = upcomingEventItems(events, now);
  const past = events.items
    .filter((event) => eventState(event.data, now) === "Past")
    .sort((a, b) => Number(b.data.startsAt ?? 0) - Number(a.data.startsAt ?? 0))
    .map((event) => eventCardItem(event, events, now));
  return [...upcoming, ...past];
}

/** Every upcoming event, soonest first. Cancelled and postponed events stay visible with their status. */
export function upcomingEventItems(events: ContentBundle, now: number) {
  return events.items
    .filter((event) => eventState(event.data, now) !== "Past")
    .sort((a, b) => Number(a.data.startsAt ?? 0) - Number(b.data.startsAt ?? 0))
    .map((event) => eventCardItem(event, events, now));
}
