import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { adminIdentity, logActivity } from "./lib";

/**
 * One record per person across the website: enquiries, applications, event
 * registrations and newsletter sign-ups are joined by email address.
 */

const normalise = (email: string) => email.trim().toLowerCase();

export const list = query({
  args: { search: v.optional(v.string()) },
  handler: async (ctx, { search }) => {
    await adminIdentity(ctx);
    const needle = (search ?? "").trim().toLowerCase();

    type Person = {
      email: string;
      name: string;
      enquiries: number;
      applications: number;
      registrations: number;
      subscriber: "Subscribed" | "Pending" | "Unsubscribed" | null;
      lastAt: number;
      consentAt: number | null;
    };
    const people = new Map<string, Person>();
    const get = (email: string, name: string, at: number) => {
      const key = normalise(email);
      let person = people.get(key);
      if (!person) {
        person = { email: key, name, enquiries: 0, applications: 0, registrations: 0, subscriber: null, lastAt: at, consentAt: null };
        people.set(key, person);
      }
      if (name && (!person.name || at >= person.lastAt)) person.name = name;
      person.lastAt = Math.max(person.lastAt, at);
      return person;
    };

    for (const row of await ctx.db.query("enquiries").collect()) {
      const person = get(row.email, row.name, row.lastActivityAt ?? row.createdAt);
      if (row.kind === "application") person.applications += 1;
      else person.enquiries += 1;
      person.consentAt = Math.max(person.consentAt ?? 0, row.createdAt);
    }
    for (const row of await ctx.db.query("registrations").collect()) {
      const person = get(row.email, row.name, row.createdAt);
      person.registrations += 1;
    }
    for (const row of await ctx.db.query("subscribers").collect()) {
      const person = get(row.email, "", row.updatedAt);
      person.subscriber = row.status;
      if (row.status === "Subscribed") person.consentAt = Math.max(person.consentAt ?? 0, row.confirmedAt ?? row.consentAt ?? row.createdAt);
    }

    let result = [...people.values()].sort((a, b) => b.lastAt - a.lastAt);
    if (needle) result = result.filter((person) => `${person.name} ${person.email}`.toLowerCase().includes(needle));
    return result.slice(0, 300).map((person) => ({ ...person, consentAt: person.consentAt || null }));
  },
});

export const detail = query({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    await adminIdentity(ctx);
    const key = normalise(email);
    const enquiries = await ctx.db.query("enquiries").withIndex("by_email", (q) => q.eq("email", key)).order("desc").take(100);
    const registrations = await ctx.db.query("registrations").withIndex("by_email", (q) => q.eq("email", key)).collect();
    const subscribers = await ctx.db.query("subscribers").withIndex("by_email", (q) => q.eq("email", key)).collect();
    const withEvents = await Promise.all(
      registrations.map(async (row) => {
        const event = await ctx.db.get(row.eventId);
        return { ...row, eventTitle: event?.title ?? "Event" };
      }),
    );
    return {
      email: key,
      enquiries,
      registrations: withEvents.sort((a, b) => b.createdAt - a.createdAt),
      subscribers,
    };
  },
});

/** Stops all newsletter email to this person. Event and enquiry emails are transactional and continue. */
export const unsubscribeAll = mutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const identity = await adminIdentity(ctx, "Editor", "newsletter");
    const key = normalise(email);
    const subscribers = await ctx.db.query("subscribers").withIndex("by_email", (q) => q.eq("email", key)).collect();
    let changed = 0;
    for (const row of subscribers) {
      if (row.status !== "Unsubscribed") {
        await ctx.db.patch(row._id, { status: "Unsubscribed", updatedAt: Date.now() });
        changed += 1;
      }
    }
    await logActivity(ctx, identity.email, "Unsubscribed all email", "Person", key, changed ? `${changed} record changed` : undefined);
    return { changed };
  },
});
