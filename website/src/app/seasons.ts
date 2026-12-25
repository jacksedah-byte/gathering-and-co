/**
 * Seasons: holiday hero, decoration and logo accent, set in the CMS (Settings › Seasons).
 * The first switched-on season whose dates include today (Nairobi) is the active one.
 * Until the CMS saves its own list, DEFAULT_SEASONS applies.
 */

export type SeasonTheme = "festive" | "new-year" | "eid" | "diwali" | "easter" | "kenya" | "valentines" | "brand";
export type LogoAccent = "none" | "santa-hat";

export type CmsSeason = {
  id: string;
  name: string;
  enabled: boolean;
  /** YYYY-MM-DD, inclusive, Nairobi time. */
  start?: string;
  end?: string;
  theme: SeasonTheme;
  logoAccent: LogoAccent;
  /** Replace the homepage hero while the season is on. */
  heroEnabled: boolean;
  kicker: string;
  headline: string;
  /** The part of the headline shown in the accent colour, on its own line. */
  highlight: string;
  body: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  /** A short notice under the buttons, e.g. holiday hours. Empty hides it. */
  noticeTitle: string;
  noticeBody: string;
  /** The words inside the decoration. */
  badgeTop: string;
  badgeTitle: string;
  badgeNote: string;
};

export const SEASON_THEMES: { value: SeasonTheme; label: string; hint: string }[] = [
  { value: "festive", label: "Festive (Christmas)", hint: "A lit tree with gifts and a lantern, a glowing star and falling snow" },
  { value: "new-year", label: "New Year", hint: "Gold and white lights, a ring of sparkles" },
  { value: "eid", label: "Eid", hint: "A gold crescent and lantern lights" },
  { value: "diwali", label: "Diwali", hint: "A ring of glowing lamps" },
  { value: "easter", label: "Easter", hint: "Soft spring colours with flowers" },
  { value: "kenya", label: "Kenyan national day", hint: "Black, red, green and white (Madaraka, Mashujaa, Jamhuri)" },
  { value: "valentines", label: "Valentine's Day", hint: "Hearts in warm reds" },
  { value: "brand", label: "Our colours", hint: "Brand green and navy, for any other occasion" },
];

const blank = (id: string, name: string, theme: SeasonTheme): CmsSeason => ({
  id, name, enabled: false, theme, logoAccent: "none", heroEnabled: true,
  kicker: "", headline: "", highlight: "", body: "",
  primaryLabel: "", primaryHref: "", secondaryLabel: "Send us a message", secondaryHref: "mailto:hello@thegatheringandco.online",
  noticeTitle: "", noticeBody: "", badgeTop: "", badgeTitle: "", badgeNote: "See you at the table.",
});

/** Ready-made starting points; dates that move every year are left for you to set. */
export function seasonPreset(theme: SeasonTheme, id: string): CmsSeason {
  const year = new Date().getFullYear();
  switch (theme) {
    case "festive":
      return { ...blank(id, `Festive season ${year}`, theme), logoAccent: "santa-hat", start: `${year}-12-15`, end: `${year + 1}-01-01`,
        kicker: `Season's greetings · ${year}`, headline: "This season,", highlight: "gather close.",
        body: "Thank you for every table you joined, every room you filled and every conversation you started with us this year. From all of us at The Gathering & Co., wishing you rest, joy and good company this festive season.",
        primaryLabel: `See what's coming in ${year + 1}`, primaryHref: "/events", secondaryLabel: "Send us a season's greeting",
        noticeTitle: "Holiday hours.", noticeBody: "Our team is resting from [START DATE] to [END DATE]. Replies to hello@thegatheringandco.online resume on [RETURN DATE].",
        badgeTop: `${year} · ${year + 1}`, badgeTitle: "Thank you for gathering with us", badgeNote: "See you at the table next year." };
    case "new-year":
      return { ...blank(id, `New Year ${year + 1}`, theme), start: `${year + 1}-01-01`, end: `${year + 1}-01-07`,
        kicker: `Happy New Year · ${year + 1}`, headline: "A new year", highlight: "to come together.",
        body: "Here's to the gatherings, experiences and partnerships ahead. We can't wait to share the table with you again.",
        primaryLabel: "Plan a gathering", primaryHref: "/start-a-project", badgeTop: "Happy New Year", badgeTitle: String(year + 1), badgeNote: "Good things happen when people come together." };
    case "eid":
      return { ...blank(id, "Eid Mubarak", theme), kicker: "Eid Mubarak", headline: "Wishing you peace,", highlight: "joy and togetherness.",
        body: "To everyone celebrating, from all of us at The Gathering & Co.: Eid Mubarak. May your tables be full and your homes be warm.",
        primaryLabel: "Get in touch", primaryHref: "/contact", badgeTop: "Eid Mubarak", badgeTitle: "From our table to yours", badgeNote: "" };
    case "diwali":
      return { ...blank(id, "Happy Diwali", theme), kicker: "Happy Diwali", headline: "May every light", highlight: "bring us together.",
        body: "Wishing everyone celebrating a bright and joyful Diwali, from all of us at The Gathering & Co.",
        primaryLabel: "Get in touch", primaryHref: "/contact", badgeTop: "Happy Diwali", badgeTitle: "Light, joy and good company", badgeNote: "" };
    case "easter":
      return { ...blank(id, "Easter", theme), kicker: "Happy Easter", headline: "A season of", highlight: "new beginnings.",
        body: "Wishing you and your loved ones a peaceful and joyful Easter, from all of us at The Gathering & Co.",
        primaryLabel: "Get in touch", primaryHref: "/contact", badgeTop: "Happy Easter", badgeTitle: "Rest, renew, gather", badgeNote: "" };
    case "kenya":
      return { ...blank(id, "Kenyan national day", theme), kicker: "Happy [Madaraka / Mashujaa / Jamhuri] Day", headline: "Proud to gather", highlight: "here at home.",
        body: "Celebrating the people, stories and communities that make Kenya. Happy [holiday name] from all of us at The Gathering & Co.",
        primaryLabel: "See our work", primaryHref: "/experiences", badgeTop: "Kenya", badgeTitle: "Happy [holiday name]", badgeNote: "Good things happen when people come together." };
    case "valentines":
      return { ...blank(id, "Valentine's Day", theme), start: `${year + 1}-02-14`, end: `${year + 1}-02-14`, kicker: "Happy Valentine's Day", headline: "Here's to the people", highlight: "who make it special.",
        body: "Every gathering starts with people who care. Happy Valentine's Day from all of us at The Gathering & Co.",
        primaryLabel: "Plan a gathering", primaryHref: "/start-a-project", badgeTop: "14 February", badgeTitle: "Made with love", badgeNote: "" };
    default:
      return { ...blank(id, "Special occasion", theme), kicker: "[Occasion]", headline: "[Your headline]", highlight: "[in green]", body: "[A sentence or two for visitors.]",
        primaryLabel: "Get in touch", primaryHref: "/contact", badgeTop: "[Occasion]", badgeTitle: "[Words in the circle]", badgeNote: "" };
  }
}

/** This year's festive season, on until 1 January. Replaced by whatever the CMS saves. */
export const DEFAULT_SEASONS: CmsSeason[] = [
  { ...seasonPreset("festive", "festive-2026"), name: "Festive season 2026", enabled: true, start: "2026-12-15", end: "2027-01-01",
    kicker: "Season's greetings · 2026", primaryLabel: "See what's coming in 2027", badgeTop: "2026 · 2027",
    noticeBody: "Our team is resting from **24 Dec 2026** to **4 Jan 2027**. Replies to hello@thegatheringandco.online resume on **5 Jan 2027**." },
];

export function seasonList(extras: { seasons?: CmsSeason[] } | undefined): CmsSeason[] {
  return extras?.seasons ?? DEFAULT_SEASONS;
}

function todayInNairobi(now: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function seasonIsOn(season: CmsSeason, now: Date | string = new Date()) {
  if (!season.enabled) return false;
  const today = typeof now === "string" ? now : todayInNairobi(now);
  if (season.start && today < season.start) return false;
  if (season.end && today > season.end) return false;
  return true;
}

/** The season on today, or a named one for a CMS preview (?season=<id>). */
export function activeSeason(extras: { seasons?: CmsSeason[] } | undefined, now: Date | string | null, previewId?: string | null): CmsSeason | null {
  const list = seasonList(extras);
  if (previewId) return list.find((s) => s.id === previewId) ?? null;
  if (now === null) return null;
  return list.find((s) => seasonIsOn(s, now)) ?? null;
}

export function nairobiDay(at: number | Date) {
  return todayInNairobi(typeof at === "number" ? new Date(at) : at);
}

/** The logo with the season's accent, for the built-in logo files only. */
export function seasonalLogo(src: string, season: CmsSeason | null) {
  if (!season || season.logoAccent !== "santa-hat") return src;
  const m = src.match(/^\/brand\/(logo-(?:horizontal|circle)(?:-[a-z-]+)?)\.(svg|png)$/);
  if (!m || m[1].endsWith("-holiday")) return src;
  return `/brand/${m[1]}-holiday.${m[2]}`;
}
