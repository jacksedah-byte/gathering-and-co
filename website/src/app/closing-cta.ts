/**
 * Calls to action shown just above the footer (Settings › Closing calls to action).
 * Each one says which pages it appears on; the first switched-on match for a page is shown.
 */

export const CTA_ICONS = [
  { value: "calendar", label: "Calendar (events)" },
  { value: "layers", label: "Layers (programmes)" },
  { value: "megaphone", label: "Megaphone (speaking)" },
  { value: "people", label: "People (partnerships)" },
  { value: "handshake", label: "Handshake" },
  { value: "spark", label: "Spark (ideas)" },
  { value: "globe", label: "Globe" },
  { value: "ticket", label: "Ticket" },
  { value: "mic", label: "Microphone" },
  { value: "chart", label: "Chart (impact)" },
] as const;
export type CtaIcon = (typeof CTA_ICONS)[number]["value"];

export type CtaCard = { icon: CtaIcon | string; label: string; href?: string };

export type ClosingCta = {
  id: string;
  name: string;
  enabled: boolean;
  /** "all", or paths one per line / comma-separated; a trailing * matches a section (e.g. /events*). */
  pages: string;
  kicker: string;
  /** First line of the headline. */
  headline: string;
  /** Second line, underlined. */
  highlight: string;
  body: string;
  primaryLabel: string;
  primaryHref: string;
  /** Left empty, the second button opens the booking calendar from Settings. */
  secondaryLabel: string;
  secondaryHref: string;
  image?: string;
  imageAlt: string;
  cards: CtaCard[];
};

export const NAIROBI_SKYLINE = "/brand/cta-nairobi-skyline.webp?v=2";

export const DEFAULT_CTAS: ClosingCta[] = [
  {
    id: "partner",
    name: "Partner with us",
    enabled: true,
    pages: "/",
    kicker: "Ready to collaborate?",
    headline: "Partner with",
    highlight: "The Gathering & Co.",
    body: "Let’s design, convene and deliver events, programmes and experiences that bring people together, shape ideas and create lasting impact in Kenya, Africa and beyond.",
    primaryLabel: "Start a project",
    primaryHref: "/start-a-project",
    secondaryLabel: "Book a call",
    secondaryHref: "",
    image: NAIROBI_SKYLINE,
    imageAlt: "The Nairobi skyline at dusk, with the Kenyatta International Convention Centre lit up",
    cards: [
      { icon: "calendar", label: "Events & Convening", href: "/what-we-do" },
      { icon: "layers", label: "Programmes & Initiatives", href: "/platforms" },
      { icon: "megaphone", label: "Speaking & Thought Leadership", href: "/experiences#speaking" },
      { icon: "people", label: "Partnerships & Collaborations", href: "/partnerships" },
    ],
  },
];

export function ctaList(extras: { ctas?: ClosingCta[] } | undefined): ClosingCta[] {
  return extras?.ctas ?? DEFAULT_CTAS;
}

export function ctaPathMatches(pages: string | undefined, path: string) {
  const list = (pages ?? "all").split(/[\n,]/).map((p) => p.trim()).filter(Boolean);
  if (!list.length || list.some((p) => p.toLowerCase() === "all")) return true;
  return list.some((p) => (p.endsWith("*") ? path.startsWith(p.slice(0, -1)) : path === p || path === `${p}/`));
}

/** Pages that never show a closing call to action. */
const NEVER = /^\/(admin|sign-in|callback|preview|start-a-project|contact)(\/|$)/;

export function ctaForPath(list: ClosingCta[], path: string): ClosingCta | null {
  if (NEVER.test(path)) return null;
  return list.find((c) => c.enabled && ctaPathMatches(c.pages, path)) ?? null;
}

export function blankCta(id: string): ClosingCta {
  return { ...DEFAULT_CTAS[0]!, id, name: "New call to action", enabled: false, pages: "all", cards: DEFAULT_CTAS[0]!.cards.map((c) => ({ ...c })) };
}
