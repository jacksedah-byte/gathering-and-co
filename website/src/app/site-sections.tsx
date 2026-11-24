import Link from "next/link";
import type { ReactNode } from "react";
import { SECTION_SEEDS } from "../../convex/sectionSeeds";
import type { IconName } from "./animated-icons";
import { getCollection, str } from "./cms-data";
import { safeCmsHref } from "./cms-content";
import { Md } from "./cms-render";

export type SectionItem = { label?: string; icon?: IconName; title: string; text?: string };
export type Section = {
  hidden: boolean;
  eyebrow: string;
  heading: string;
  headingAccent: string;
  headingSize: string;
  intro: string;
  body: string;
  items: SectionItem[];
  buttonLabel: string;
  buttonUrl: string;
};
export type SectionMap = Record<string, Section>;

function toSection(data: Record<string, unknown>): Section {
  const items = Array.isArray(data.items) ? data.items : [];
  return {
    hidden: data.hidden === true,
    eyebrow: str(data.eyebrow),
    heading: str(data.heading),
    headingAccent: str(data.headingAccent),
    headingSize: str(data.headingSize),
    intro: str(data.intro),
    body: str(data.body),
    items: items
      .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
      .map((item) => ({ label: str(item.label) || undefined, icon: (str(item.icon) || undefined) as IconName | undefined, title: str(item.title), text: str(item.text) || undefined }))
      .filter((item) => item.title || item.text),
    buttonLabel: str(data.buttonLabel),
    buttonUrl: safeCmsHref(str(data.buttonUrl)),
  };
}

const SEEDS: SectionMap = Object.fromEntries(SECTION_SEEDS.map((seed) => [seed.slug, toSection(seed.data)]));

/** Every editable section, from the CMS (Page sections), falling back to the built-in wording. */
export async function getSections(): Promise<SectionMap> {
  const bundle = await getCollection("sections");
  const live: SectionMap = Object.fromEntries(bundle.items.map((item) => [item.slug, toSection(item.data)]));
  return { ...SEEDS, ...live };
}

export function section(map: SectionMap, slug: string): Section {
  return map[slug] ?? SEEDS[slug] ?? toSection({});
}

/** Heading with its optional second line in green. */
export function SectionHeading({ s, fallback }: { s: Section; fallback?: ReactNode }) {
  if (!s.heading && !s.headingAccent) return <>{fallback}</>;
  const zoom = ({ Larger: 1.15, Large: 1.3, "Extra large": 1.5 } as Record<string, number>)[s.headingSize];
  const heading = <><Md text={s.heading} />{s.headingAccent && <>{s.heading && <br />}<em><Md text={s.headingAccent} /></em></>}</>;
  return zoom ? <span style={{ display: "inline-block", zoom }}><Md text={heading} /></span> : heading;
}

export function SectionButton({ s, className = "button button-light" }: { s: Section; className?: string }) {
  if (!s.buttonLabel || !s.buttonUrl) return null;
  return <Link className={className} href={s.buttonUrl}><Md text={s.buttonLabel} /></Link>;
}

export function paragraphs(text: string) {
  return text.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
}
