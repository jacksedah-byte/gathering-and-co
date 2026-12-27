"use client";

/** Editor fields and starting content for the page-builder sections added in 2027. */
import type { CmsPageBlock, CmsPageBlockItem, CmsPageBlockType } from "../cms-content";
import CmsMediaField from "../cms-media-field";

type Props = { block: CmsPageBlock; update: (patch: Partial<CmsPageBlock>) => void };

export const SECTIONS_2027: [CmsPageBlockType, string][] = [
  ["countdown", "Countdown"],
  ["timeline", "Timeline"],
  ["pricing", "Pricing & packages"],
  ["testimonials", "Testimonials (live)"],
  ["events-list", "Upcoming events (live)"],
  ["team-grid", "Team (live)"],
  ["map", "Map & directions"],
  ["split", "Image and text"],
  ["buttons", "Button row"],
  ["ticker", "Moving ticker"],
];
export const SECTION_TYPES_2027 = SECTIONS_2027.map(([t]) => t);

export const SECTION_DEFAULTS_2027: Partial<Record<CmsPageBlockType, Partial<CmsPageBlock>>> = {
  countdown: { eyebrow: "Save the date", title: "The countdown is on.", body: "Doors open soon. Register to secure your place.", targetDate: "", linkLabel: "Register now", linkUrl: "/events", items: [{ title: "It's happening now. See you there." }] },
  timeline: { eyebrow: "The journey", title: "How the day unfolds.", items: [{ label: "08:30", title: "Arrival and coffee", body: "Registration and networking." }, { label: "09:30", title: "Opening session", body: "Welcome and keynote." }, { label: "13:00", title: "Lunch", body: "Conversations over a shared table." }] },
  pricing: { eyebrow: "Packages", title: "Choose how you take part.", items: [{ label: "Supporter", title: "Community", value: "[Price]", body: "For organisations starting out with us.", features: ["Logo on the event page", "Two guest passes"], linkLabel: "Enquire", href: "/partnerships" }, { label: "Partner", title: "Partner", value: "[Price]", question: "Most popular", body: "Visible across the programme.", features: ["Everything in Community", "Speaking slot", "Six guest passes"], linkLabel: "Become a partner", href: "/partnerships" }] },
  testimonials: { eyebrow: "In their words", title: "What people say after they gather with us.", limit: 6 },
  "events-list": { eyebrow: "Coming up", title: "Upcoming gatherings", limit: 3, linkLabel: "See all events", linkUrl: "/events", items: [{ title: "New dates are on the way. Join the newsletter to hear first." }] },
  "team-grid": { eyebrow: "The people", title: "The team behind the room.", limit: 8, linkLabel: "Meet the whole team", linkUrl: "/our-team" },
  map: { eyebrow: "Find us", title: "Where we gather.", body: "We are based in Nairobi and work across Kenya and beyond.", linkUrl: "Nairobi, Kenya", items: [{ label: "Hours", title: "Monday to Friday, 09:00 to 17:00 EAT" }] },
  split: { eyebrow: "Why it matters", title: "Purpose before production.", body: "Every project begins with the people who need to be in the room.", filter: "left", items: [{ title: "Clear purpose" }, { title: "Calm delivery" }, { title: "Lasting connections" }], linkLabel: "Start a project", linkUrl: "/start-a-project" },
  buttons: { eyebrow: "Next steps", title: "Where would you like to go?", items: [{ label: "Start a project", href: "/start-a-project" }, { label: "Book a call", href: "/contact" }, { label: "See our work", href: "/experiences" }] },
  ticker: { title: "What we do", items: [{ title: "Events" }, { title: "Convenings" }, { title: "Programmes" }, { title: "Speaking" }, { title: "Partnerships" }] },
};

export function BuilderSectionFields2027({ block, update }: Props) {
  const items = block.items ?? [];
  const setItem = (i: number, patch: Partial<CmsPageBlockItem>) => update({ items: items.map((it, k) => (k === i ? { ...it, ...patch } : it)) });
  const remove = (i: number) => update({ items: items.filter((_, k) => k !== i) });
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    update({ items: next });
  };
  const tools = (i: number) => (
    <div className="builder-item-tools">
      <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
      <button type="button" aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)}>↓</button>
      <button type="button" aria-label="Remove" onClick={() => remove(i)}>×</button>
    </div>
  );
  const add = (item: CmsPageBlockItem, label: string) => <button type="button" className="builder-add-faq" onClick={() => update({ items: [...items, item] })}>+ {label}</button>;
  const link = (
    <div className="builder-media-fields">
      <label>Button label<input value={block.linkLabel ?? ""} onChange={(e) => update({ linkLabel: e.target.value })} /></label>
      <label>Button link<input value={block.linkUrl ?? ""} onChange={(e) => update({ linkUrl: e.target.value })} placeholder="/events" /></label>
    </div>
  );
  const limit = (label: string, max = 12) => (
    <label>{label}<input type="number" min={1} max={max} value={block.limit ?? ""} onChange={(e) => update({ limit: e.target.value ? Math.max(1, Math.min(max, Number(e.target.value))) : undefined })} /></label>
  );

  switch (block.type) {
    case "countdown":
      return <div className="builder-faq-fields">
        <span>Countdown</span>
        <label>Counts down to (Nairobi time)<input type="datetime-local" value={block.targetDate ?? ""} onChange={(e) => update({ targetDate: e.target.value })} /></label>
        <label>Message once it is over<input value={items[0]?.title ?? ""} onChange={(e) => update({ items: [{ ...(items[0] ?? {}), title: e.target.value }] })} /></label>
        {link}
      </div>;
    case "timeline":
      return <div className="builder-faq-fields">
        <span>Moments ({items.length})</span>
        {items.map((it, i) => <div key={i} className="builder-item-card">{tools(i)}
          <label>Time or date<input value={it.label ?? ""} onChange={(e) => setItem(i, { label: e.target.value })} placeholder="09:30 or March 2027" /></label>
          <label>Heading<input value={it.title ?? ""} onChange={(e) => setItem(i, { title: e.target.value })} /></label>
          <label>Description<textarea rows={2} value={it.body ?? ""} onChange={(e) => setItem(i, { body: e.target.value })} /></label>
        </div>)}
        {add({ label: "", title: "New moment", body: "" }, "Add a moment")}
        {link}
      </div>;
    case "pricing":
      return <div className="builder-faq-fields">
        <span>Packages ({items.length})</span>
        {items.map((it, i) => <div key={i} className="builder-item-card">{tools(i)}
          <label>Small label<input value={it.label ?? ""} onChange={(e) => setItem(i, { label: e.target.value })} placeholder="Partner" /></label>
          <label>Name<input value={it.title ?? ""} onChange={(e) => setItem(i, { title: e.target.value })} /></label>
          <label>Price<input value={it.value ?? ""} onChange={(e) => setItem(i, { value: e.target.value })} placeholder="KES 150,000 or On request" /></label>
          <label>Highlight badge (leave empty for none)<input value={it.question ?? ""} onChange={(e) => setItem(i, { question: e.target.value })} placeholder="Most popular" /></label>
          <label>Summary<textarea rows={2} value={it.body ?? ""} onChange={(e) => setItem(i, { body: e.target.value })} /></label>
          <label>What is included, one per line<textarea rows={4} value={(it.features ?? []).join("\n")} onChange={(e) => setItem(i, { features: e.target.value.split("\n") })} /></label>
          <label>Button label<input value={it.linkLabel ?? ""} onChange={(e) => setItem(i, { linkLabel: e.target.value })} /></label>
          <label>Button link<input value={it.href ?? ""} onChange={(e) => setItem(i, { href: e.target.value })} placeholder="/partnerships" /></label>
        </div>)}
        {add({ title: "New package", value: "[Price]", features: [] }, "Add a package")}
      </div>;
    case "testimonials":
      return <div className="builder-faq-fields">
        <span>Testimonials</span>
        <p className="builder-help">Shows testimonials from the Testimonials collection that have permission, featured ones first. They rotate every seven seconds.</p>
        {limit("How many to rotate", 12)}
      </div>;
    case "events-list":
      return <div className="builder-faq-fields">
        <span>Upcoming events</span>
        <p className="builder-help">Shows the next events from the Events collection. Past and cancelled events are left out automatically.</p>
        {limit("How many to show", 9)}
        <label>Only this event type (optional)<input value={block.filter ?? ""} onChange={(e) => update({ filter: e.target.value })} placeholder="In-house" /></label>
        <label>Message when there are none<input value={items[0]?.title ?? ""} onChange={(e) => update({ items: [{ ...(items[0] ?? {}), title: e.target.value }] })} /></label>
        {link}
      </div>;
    case "team-grid":
      return <div className="builder-faq-fields">
        <span>Team</span>
        <p className="builder-help">Shows people from the Team collection, in its order.</p>
        {limit("How many to show", 24)}
        <label>Only this group (optional)<input value={block.filter ?? ""} onChange={(e) => update({ filter: e.target.value })} placeholder="Leadership" /></label>
        {link}
      </div>;
    case "map":
      return <div className="builder-faq-fields">
        <span>Map</span>
        <label>Address or Google Maps link<input value={block.linkUrl ?? ""} onChange={(e) => update({ linkUrl: e.target.value })} placeholder="Kenya National Theatre, Nairobi" /></label>
        {items.map((it, i) => <div key={i} className="builder-item-card">{tools(i)}
          <label>Label<input value={it.label ?? ""} onChange={(e) => setItem(i, { label: e.target.value })} placeholder="Parking" /></label>
          <label>Detail<input value={it.title ?? ""} onChange={(e) => setItem(i, { title: e.target.value })} /></label>
        </div>)}
        {add({ label: "Detail", title: "" }, "Add a detail line")}
      </div>;
    case "split":
      return <div className="builder-faq-fields">
        <span>Image and text</span>
        <CmsMediaField label="Image" kind="image" value={block.image} onChange={(image) => update({ image })} />
        <label>Describe the image for screen readers<input value={items[0]?.imageAlt ?? ""} onChange={(e) => update({ items: items.length ? items.map((it, k) => (k === 0 ? { ...it, imageAlt: e.target.value } : it)) : [{ imageAlt: e.target.value }] })} /></label>
        <label>Image side<select value={block.filter === "right" ? "right" : "left"} onChange={(e) => update({ filter: e.target.value })}><option value="left">Left</option><option value="right">Right</option></select></label>
        <span>Points ({items.filter((i) => i.title).length})</span>
        {items.map((it, i) => <div key={i} className="builder-item-card">{tools(i)}
          <label>Point<input value={it.title ?? ""} onChange={(e) => setItem(i, { title: e.target.value })} /></label>
        </div>)}
        {add({ title: "New point" }, "Add a point")}
        {link}
      </div>;
    case "buttons":
      return <div className="builder-faq-fields">
        <span>Buttons ({items.length}) · the first is the main one</span>
        {items.map((it, i) => <div key={i} className="builder-item-card">{tools(i)}
          <label>Label<input value={it.label ?? ""} onChange={(e) => setItem(i, { label: e.target.value })} /></label>
          <label>Link<input value={it.href ?? ""} onChange={(e) => setItem(i, { href: e.target.value })} placeholder="/contact or https://…" /></label>
        </div>)}
        {add({ label: "New button", href: "/" }, "Add a button")}
      </div>;
    case "ticker":
      return <div className="builder-faq-fields">
        <span>Words that scroll past ({items.length})</span>
        {items.map((it, i) => <div key={i} className="builder-item-card">{tools(i)}
          <label>Word or phrase<input value={it.title ?? ""} onChange={(e) => setItem(i, { title: e.target.value })} /></label>
        </div>)}
        {add({ title: "New word" }, "Add a word")}
      </div>;
    default:
      return null;
  }
}
