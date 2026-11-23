import { contactEmails, getCollection, getSiteConfig, str, type PublicEntry } from "../../cms-data";
import { getSections, section } from "../../site-sections";
import { TEAM_GROUPS } from "../../../../convex/collections";

/**
 * The organisation's public facts as the website shows them: name, contact details,
 * team and roles, services, platforms, experiences and headline figures. The Knowledge
 * Hub reads this regularly so its documents always match the website. Everything here is
 * already public on the site; nothing private is included.
 */
export async function GET() {
  const [site, team, services, platforms, experiences, sections] = await Promise.all([
    getSiteConfig(),
    getCollection("team"),
    getCollection("services"),
    getCollection("platforms"),
    getCollection("experiences"),
    getSections(),
  ]);
  const emails = contactEmails(site);
  const groupLabel = (key: string) => TEAM_GROUPS.find((g) => g.key === key)?.label ?? key;
  const byOrder = (a: PublicEntry, b: PublicEntry) => a.order - b.order;
  const record = section(sections, "track-record");
  const latest = Math.max(0, ...[team, services, platforms, experiences].flatMap((b) => b.items.map((i) => i.updatedAt)));

  const body = {
    source: "https://thegatheringandco.online",
    generatedAt: Date.now(),
    contentUpdatedAt: latest || null,
    organisation: {
      name: site?.companyName || "The Gathering & Co.",
      legalName: site?.organizationLegalName || "The Gathering & Co.",
      tagline: "Good things happen when people come together.",
      hashtag: "#TheGatheringAndCo",
      website: "https://thegatheringandco.online",
      email: emails.general,
      partnershipsEmail: emails.partnerships,
      phone: site?.phone || null,
      whatsapp: site?.whatsappNumber || null,
      booking: site?.bookingUrl || "https://cal.com/thegathering-co",
      address: site?.streetAddress || null,
      location: site?.location || "Nairobi, Kenya",
      hours: "Monday to Friday, 09:00–17:00 East Africa Time",
      socials: (site?.socials ?? []).map((s) => ({ label: s.label, url: s.href })),
    },
    team: [...team.items].sort(byOrder).map((p) => ({
      name: p.title,
      role: str(p.data.role),
      group: groupLabel(str(p.data.group) || "Leadership"),
    })),
    services: [...services.items].sort(byOrder).map((s) => ({ title: s.title, summary: str(s.data.promise) || str(s.data.overview) })),
    platforms: [...platforms.items].sort(byOrder).map((p) => ({ title: p.title, summary: str(p.data.description), state: str(p.data.state) })),
    experiences: [...experiences.items].sort(byOrder).map((x) => ({ title: x.title, date: str(x.data.date) })),
    figures: (record.hidden ? [] : record.items).filter((i) => i.label).map((i) => ({ value: i.label ?? "", label: i.title })),
  };
  return Response.json(body, { headers: { "Cache-Control": "public, max-age=60, s-maxage=300", "Access-Control-Allow-Origin": "*" } });
}
