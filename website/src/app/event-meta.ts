import { EVENT_TYPES } from "../../convex/collections";

export type EventType = (typeof EVENT_TYPES)[number];

/** The event type used on listings. Older events without one fall under Other. */
export function eventTypeOf(value: unknown): EventType {
  return typeof value === "string" && (EVENT_TYPES as readonly string[]).includes(value) ? (value as EventType) : "Other";
}

/** A readable label for a card badge or detail row. */
export function eventTypeLabel(value: unknown) {
  return `${eventTypeOf(value)} event`;
}

/** A class-safe key for colouring event types. */
export function eventTypeClass(value: unknown) {
  return eventTypeOf(value).toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

/** The short label used on filter buttons. */
export function eventTypeFilterLabel(value: EventType) {
  return value;
}

/** "With …" line for partner, client and community events. */
export function eventHostLine(value: unknown) {
  if (typeof value !== "string") return "";
  const host = value.trim();
  if (!host) return "";
  return /^with\b/i.test(host) ? host : `With ${host}`;
}
