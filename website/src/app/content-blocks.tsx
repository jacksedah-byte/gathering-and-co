import Link from "next/link";
import type { ReactNode } from "react";
import { IconBadge, type IconName } from "./animated-icons";
import { RichText, Md } from "./cms-render";
import { SectionButton, SectionHeading, type Section } from "./site-sections";

/** A headed section with a short introduction and a grid of numbered cards. */
export function InfoGrid({ eyebrow, title, intro, items, tone = "light", columns = 3 }: {
  eyebrow: string;
  title: ReactNode;
  intro?: ReactNode;
  items: { title: string; text: ReactNode; href?: string; icon?: IconName }[];
  tone?: "light" | "navy";
  columns?: 2 | 3 | 4;
}) {
  return <section className={`info-section info-section-${tone}`}>
    <div className="info-head">
      <p className="eyebrow"><Md text={eyebrow} /></p>
      <h2>{title}</h2>
      {intro && <p className="info-intro">{intro}</p>}
    </div>
    <div className={`info-grid info-grid-${columns}`}>
      {items.map((item, index) => {
        const number = <span className="info-index">{String(index + 1).padStart(2, "0")}</span>;
        const body = <>{item.icon ? <div className="info-card-top"><IconBadge name={item.icon} tone={tone === "navy" ? "dark" : "light"} />{number}</div> : number}<h3><Md text={item.title} /></h3><p><Md text={item.text} /></p>{item.href && <span className="info-more">Read more</span>}</>;
        return item.href ? <Link className="info-card" href={item.href} key={item.title}><Md text={body} /></Link> : <article className="info-card" key={item.title}><Md text={body} /></article>;
      })}
    </div>
  </section>;
}

/** Large figures in a row, used for the track record. */
export function StatsBand({ eyebrow, title, stats, note }: { eyebrow: string; title: ReactNode; stats: [string, string, IconName?][]; note?: ReactNode }) {
  return <section className="stats-band">
    <div className="stats-head"><p className="eyebrow"><Md text={eyebrow} /></p><h2>{title}</h2></div>
    <div className="stats-grid">{stats.map(([value, label, icon]) => <div className="stats-item" key={label}>{icon && <IconBadge name={icon} tone="dark" />}<b><Md text={value} /></b><span><Md text={label} /></span></div>)}</div>
    {note && <p className="stats-note">{note}</p>}
  </section>;
}

/** Two-column editorial text block. */
export function TextBlock({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children: ReactNode }) {
  return <section className="text-block">
    <div><p className="eyebrow"><Md text={eyebrow} /></p><h2>{title}</h2></div>
    <div className="text-block-body">{children}</div>
  </section>;
}

/* Section-driven versions: the wording comes from Page sections in the CMS. */

export function SectionGrid({ s, tone = "light", columns = 3 }: { s: Section; tone?: "light" | "navy"; columns?: 2 | 3 | 4 }) {
  if (s.hidden || !s.items.length) return null;
  return <InfoGrid eyebrow={s.eyebrow} title={<SectionHeading s={s} />} intro={s.intro || undefined} tone={tone} columns={columns} items={s.items.map((item) => ({ title: item.title, text: item.text ?? "", icon: item.icon }))} />;
}

export function SectionStats({ s, note }: { s: Section; note?: ReactNode }) {
  if (s.hidden || !s.items.length) return null;
  return <StatsBand eyebrow={s.eyebrow} title={<SectionHeading s={s} />} stats={s.items.map((item) => [item.label ?? "", item.title, item.icon] as [string, string, IconName?])} note={note ?? (s.intro || undefined)} />;
}

export function SectionText({ s }: { s: Section }) {
  if (s.hidden) return null;
  return <TextBlock eyebrow={s.eyebrow} title={<SectionHeading s={s} />}>{s.intro && <p><Md text={s.intro} /></p>}<RichText text={s.body} /></TextBlock>;
}

export function SectionBanner({ s }: { s: Section }) {
  if (s.hidden) return null;
  return <section className="route-banner"><p className="eyebrow"><Md text={s.eyebrow} /></p><h2><SectionHeading s={s} /></h2>{s.intro && <p><Md text={s.intro} /></p>}<SectionButton s={s} /></section>;
}

export const TRACK_RECORD: [string, string, IconName][] = [
  ["600+", "attendees across our gatherings", "users"],
  ["70+", "volunteers recruited and managed", "heart"],
  ["25+", "countries represented", "globe"],
  ["10+", "international organisations involved", "building"],
];
