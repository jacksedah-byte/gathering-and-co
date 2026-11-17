import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import type { MediaInfo } from "./cms-data";
import { safeLink } from "../../convex/collections";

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

function inline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0;
  let index = 0;
  for (const match of text.matchAll(pattern)) {
    const token = match[0];
    const start = match.index ?? 0;
    if (start > last) nodes.push(text.slice(last, start));
    const key = `${keyPrefix}-${index++}`;
    if (token.startsWith("**")) nodes.push(<strong key={key}>{token.slice(2, -2)}</strong>);
    else if (token.startsWith("[")) {
      const [, label, href] = token.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/) ?? [];
      const safe = safeLink(href);
      if (!safe) nodes.push(label ?? token);
      else if (safe.startsWith("/")) nodes.push(<Link key={key} href={safe}>{label}</Link>);
      else nodes.push(<a key={key} href={safe} rel="noopener noreferrer" target={safe.startsWith("https://") ? "_blank" : undefined}>{label}</a>);
    } else nodes.push(<em key={key}>{token.slice(1, -1)}</em>);
    last = start + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

/** One line of CMS wording with **bold**, *italic* and [links](https://...) shown properly. Plain text passes straight through. */
export function Md({ text }: { text: unknown }) {
  if (typeof text !== "string" || !text) return <>{typeof text === "number" ? text : null}</>;
  if (!/[*[]/.test(text)) return <>{text}</>;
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
