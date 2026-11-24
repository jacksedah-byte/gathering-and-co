import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import type { MediaInfo } from "./cms-data";
import { safeLink } from "../../convex/collections";
import { dropStrayMarks, normaliseMarks, plainText } from "./cms-plain";

/** An uploaded image, framed around its focal point. */
export function CmsImage({ media, reference, alt, className, sizes, priority }: { media: Record<string, MediaInfo>; reference: unknown; alt?: string; className?: string; sizes?: string; priority?: boolean }) {
  if (typeof reference !== "string" || !reference) return null;
  const info = reference.startsWith("convex-media:") ? media[reference] : /^https:\/\//.test(reference) ? { url: reference } as MediaInfo : undefined;
  if (!info?.url) return null;
  const style: CSSProperties = {
    objectPosition: `${info.focalX ?? 50}% ${info.focalY ?? 50}%`,
  };
  return (
    // Convex storage URLs are signed per deployment, so the Next image optimiser isn't used.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={info.url}
      alt={alt ?? info.alt ?? ""}
      width={info.width}
      height={info.height}
      sizes={sizes}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      style={style}
    />
  );
}

type Mark = { pattern: RegExp; render: (inner: string, key: string, match: RegExpMatchArray) => ReactNode };

/**
 * The wording marks the CMS buttons write. Checked in this order when two start at the same place,
 * so ***both*** wins over **bold**, and ^^ (larger) over plain text.
 */
const MARKS: Mark[] = [
  {
    pattern: /\[([^\]]+)\]\(([^)\s]+)\)/,
    render: (_inner, key, match) => {
      const label = match[1];
      const safe = safeLink(match[2]);
      if (!safe) return label;
      if (safe.startsWith("/")) return <Link key={key} href={safe}>{inline(label, key)}</Link>;
      return <a key={key} href={safe} rel="noopener noreferrer" target={safe.startsWith("https://") ? "_blank" : undefined}>{inline(label, key)}</a>;
    },
  },
  { pattern: /\^\^\^([\s\S]+?)\^\^\^/, render: (inner, key) => <span key={key} className="md-larger md-largest">{inline(inner, key)}</span> },
  { pattern: /\^\^([\s\S]+?)\^\^/, render: (inner, key) => <span key={key} className="md-larger">{inline(inner, key)}</span> },
  { pattern: /==([\s\S]+?)==/, render: (inner, key) => <mark key={key} className="md-highlight">{inline(inner, key)}</mark> },
  { pattern: /\*\*\*([\s\S]+?)\*\*\*/, render: (inner, key) => <strong key={key}><em>{inline(inner, key)}</em></strong> },
  { pattern: /\*\*([\s\S]+?)\*\*/, render: (inner, key) => <strong key={key}>{inline(inner, key)}</strong> },
  { pattern: /__([^_]+?)__/, render: (inner, key) => <strong key={key}>{inline(inner, key)}</strong> },
  { pattern: /\*(?=\S)([^*]+?)\*/, render: (inner, key) => <em key={key}>{inline(inner, key)}</em> },
];

function inline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let rest = normaliseMarks(text);
  let index = 0;
  while (rest) {
    let best: { mark: Mark; match: RegExpMatchArray } | null = null;
    for (const mark of MARKS) {
      const match = rest.match(mark.pattern);
      if (match && match.index !== undefined && (!best || match.index < best.match.index!)) best = { mark, match };
    }
    if (!best) {
      nodes.push(dropStrayMarks(rest));
      break;
    }
    const start = best.match.index!;
    if (start > 0) nodes.push(dropStrayMarks(rest.slice(0, start)));
    const key = `${keyPrefix}-${index++}`;
    const inner = best.match[1] ?? "";
    // Keep spaces that were selected along with the words outside the styling.
    const lead = inner.match(/^\s*/)?.[0] ?? "";
    const trail = inner.match(/\s*$/)?.[0] ?? "";
    if (lead) nodes.push(lead);
    nodes.push(best.mark.render(inner.trim(), key, best.match));
    if (trail && trail !== inner) nodes.push(trail);
    rest = rest.slice(start + best.match[0].length);
  }
  return nodes.filter((node) => node !== "");
}

export { plainText };

/** One line of CMS wording with **bold**, *italic*, ^^larger^^, ==highlight== and [links](https://...) shown properly. Anything that isn't text passes straight through. */
export function Md({ text }: { text: ReactNode }) {
  if (typeof text === "number") return <>{text}</>;
  if (typeof text !== "string") return <>{text ?? null}</>;
  if (!text) return null;
  if (!/[*[^=_]/.test(text)) return <>{text}</>;
  return <>{inline(text, "md")}</>;
}

/**
 * Renders the CMS's simple formatting: blank lines between paragraphs,
 * ## headings, - bullets, 1. numbered items, > quotes, **bold**, *italic* and links.
 * Nothing is rendered as raw HTML.
 */
export function RichText({ text, className }: { text: unknown; className?: string }) {
  if (typeof text !== "string" || !text.trim()) return null;
  const blocks = text.replace(/\r\n/g, "\n").split(/\n\s*\n/);
  return (
    <div className={className ? `cms-richtext ${className}` : "cms-richtext"}>
      {blocks.map((block, blockIndex) => {
        const lines = block.split("\n").filter((line) => line.trim());
        const key = `b${blockIndex}`;
        if (!lines.length) return null;
        if (lines.every((line) => /^\s*[-*]\s+/.test(line))) {
          return <ul key={key}>{lines.map((line, index) => <li key={index}>{inline(line.replace(/^\s*[-*]\s+/, ""), `${key}-${index}`)}</li>)}</ul>;
        }
        if (lines.every((line) => /^\s*\d+[.)]\s+/.test(line))) {
          return <ol key={key}>{lines.map((line, index) => <li key={index}>{inline(line.replace(/^\s*\d+[.)]\s+/, ""), `${key}-${index}`)}</li>)}</ol>;
        }
        if (lines.every((line) => /^\s*>\s?/.test(line))) {
          return <blockquote key={key}>{inline(lines.map((line) => line.replace(/^\s*>\s?/, "")).join(" "), key)}</blockquote>;
        }
        const heading = lines[0].match(/^(#{2,3})\s+(.+)$/);
        if (heading && lines.length === 1) {
          return heading[1].length === 2 ? <h2 key={key}>{inline(heading[2], key)}</h2> : <h3 key={key}>{inline(heading[2], key)}</h3>;
        }
        return <p key={key}>{lines.map((line, index) => <span key={index}>{index > 0 && <br />}{inline(line, `${key}-${index}`)}</span>)}</p>;
      })}
    </div>
  );
}

const NAIROBI = "Africa/Nairobi";

export function formatDate(value: unknown, style: "long" | "short" = "long") {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: style === "long" ? "long" : "short", year: "numeric", timeZone: "UTC" }).format(Date.UTC(year, month - 1, day));
  }
  if (typeof value === "number") {
    return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: style === "long" ? "long" : "short", year: "numeric", timeZone: NAIROBI }).format(value);
  }
  return "";
}

export function formatTime(value: number) {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: NAIROBI }).format(value);
}

/** “Thu 12 March 2026 · 09:00–17:00” in Nairobi time. */
export function formatEventWhen(startsAt: unknown, endsAt: unknown) {
  if (typeof startsAt !== "number") return "";
  const day = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: NAIROBI });
  const start = `${day.format(startsAt)} · ${formatTime(startsAt)}`;
  if (typeof endsAt !== "number" || endsAt <= startsAt) return start;
  const sameDay = day.format(startsAt) === day.format(endsAt);
  return sameDay ? `${start}–${formatTime(endsAt)}` : `${start} to ${day.format(endsAt)} · ${formatTime(endsAt)}`;
}

export function eventDateParts(startsAt: unknown) {
  if (typeof startsAt !== "number") return { day: "", month: "", year: "" };
  const parts = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: NAIROBI }).formatToParts(startsAt);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return { day: get("day"), month: get("month").toUpperCase(), year: get("year") };
}

export function formatBytes(size?: number) {
  if (!size) return "";
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter((part) => /^[A-Za-z]/.test(part))
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

export function JsonLd({ data }: { data: unknown }) {
  // Escape "<" so content can never close the script tag.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
