/** Turns a pasted link into a safe embed address. Only these services can be embedded. */
export type EmbedKind = "video" | "map" | "booking" | "form";

export const EMBED_HELP = "Paste a YouTube, Vimeo, Google Maps, Cal.com, Calendly or Google Forms link.";

export function embedSrc(raw: string): { url: string; kind: EmbedKind } | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  const host = u.hostname.replace(/^www\./, "");
  if (host === "youtube.com" || host === "m.youtube.com") {
    const id = u.searchParams.get("v") ?? (u.pathname.startsWith("/embed/") || u.pathname.startsWith("/shorts/") ? u.pathname.split("/")[2] : "");
    return id ? { url: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`, kind: "video" } : null;
  }
  if (host === "youtu.be") {
    const id = u.pathname.slice(1);
    return id ? { url: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`, kind: "video" } : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = u.pathname.split("/").filter(Boolean).pop() ?? "";
    return /^\d+$/.test(id) ? { url: `https://player.vimeo.com/video/${id}`, kind: "video" } : null;
  }
  if ((host === "google.com" || host === "maps.google.com") && u.pathname.startsWith("/maps")) {
    if (u.pathname.startsWith("/maps/embed")) return { url: u.toString(), kind: "map" };
    const q = u.searchParams.get("q") ?? decodeURIComponent(u.pathname.split("/place/")[1]?.split("/")[0] ?? "").replace(/\+/g, " ");
    return q ? { url: `https://maps.google.com/maps?q=${encodeURIComponent(q)}&output=embed`, kind: "map" } : null;
  }
  if (host === "cal.com" || host === "app.cal.com") {
    const path = u.pathname.replace(/\/embed\/?$/, "");
    return { url: `https://cal.com${path}/embed`, kind: "booking" };
  }
  if (host === "calendly.com") return { url: `https://calendly.com${u.pathname}?hide_gdpr_banner=1`, kind: "booking" };
  if (host === "docs.google.com" && u.pathname.startsWith("/forms/")) {
    const path = u.pathname.replace(/\/(viewform|edit)?\/?$/, "");
    return { url: `https://docs.google.com${path}/viewform?embedded=true`, kind: "form" };
  }
  return null;
}
