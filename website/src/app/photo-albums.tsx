import Link from "next/link";
import { str, type ContentBundle, type PublicEntry } from "./cms-data";
import { CmsImage, formatDate, Md } from "./cms-render";

type Album = {
  key: string;
  title: string;
  href: string;
  kind: string;
  date: string;
  cover?: string;
  count: number;
  media: ContentBundle["media"];
  sort: number;
};

function photosOf(entry: PublicEntry) {
  return Array.isArray(entry.data.photos) ? (entry.data.photos as { image?: string }[]).filter((p) => typeof p.image === "string" && p.image) : [];
}

/**
 * Every set of published photos on the site: standalone galleries, and the
 * photos uploaded onto events and projects (shown once consent is confirmed).
 */
export function collectAlbums({ galleries, events, experiences }: { galleries?: ContentBundle; events?: ContentBundle; experiences?: ContentBundle }): Album[] {
  const albums: Album[] = [];
  for (const g of galleries?.items ?? []) {
    const photos = photosOf(g);
    if (!photos.length) continue;
    albums.push({ key: `g-${g.id}`, title: g.title, href: `/gallery/${g.slug}`, kind: "Gallery", date: [formatDate(g.data.date), str(g.data.location)].filter(Boolean).join(" · "), cover: photos[0].image, count: photos.length, media: galleries!.media, sort: Number(new Date(str(g.data.date) || 0)) || g.updatedAt });
  }
  for (const e of events?.items ?? []) {
    const photos = e.data.photoConsent === true ? photosOf(e) : [];
    if (!photos.length) continue;
    albums.push({ key: `e-${e.id}`, title: e.title, href: `/events/${e.slug}#photos`, kind: "Event", date: formatDate(e.data.startsAt), cover: (e.data.coverImage as string) || photos[0].image, count: photos.length, media: events!.media, sort: Number(e.data.startsAt ?? 0) || e.updatedAt });
  }
  for (const x of experiences?.items ?? []) {
    const photos = x.data.photoConsent === true ? photosOf(x) : [];
    if (!photos.length) continue;
    albums.push({ key: `x-${x.id}`, title: x.title, href: `/experiences/${x.slug}#photos`, kind: "Project", date: str(x.data.date), cover: (x.data.coverImage as string) || photos[0].image, count: photos.length, media: experiences!.media, sort: x.updatedAt });
  }
  return albums.sort((a, b) => b.sort - a.sort);
}

/** A grid of photo albums. Each card opens the album, where photos open full screen. */
export function PhotoAlbums({ albums, limit }: { albums: Album[]; limit?: number }) {
  const shown = limit ? albums.slice(0, limit) : albums;
  return <div className="cms-card-grid cms-card-grid-wide">
    {shown.map((album) => <Link className="cms-card cms-gallery-card" key={album.key} href={album.href}>
      {album.cover ? <CmsImage className="cms-card-image" media={album.media} reference={album.cover} alt="" /> : <span className="cms-card-image cms-card-image-empty" aria-hidden="true">▦</span>}
      <p className="eyebrow">{[album.kind, album.date].filter(Boolean).join(" · ")}</p>
      <h3><Md text={album.title} /></h3>
      <p className="cms-muted">{album.count} {album.count === 1 ? "photo" : "photos"}</p>
      <span className="row-button" aria-hidden="true">View photos</span>
    </Link>)}
  </div>;
}
