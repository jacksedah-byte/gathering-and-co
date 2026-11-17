import Link from "next/link";
import { str, type ContentBundle, type PublicEntry } from "./cms-data";
import { formatDate, Md } from "./cms-render";
import { galleryPhotos } from "./entry-views";
import type { GalleryPhoto } from "./gallery-grid";

export type Album = {
  key: string;
  title: string;
  href: string;
  kind: string;
  date: string;
  cover?: GalleryPhoto;
  count: number;
  photos: GalleryPhoto[];
  sort: number;
};

/**
 * Every set of published photos on the site: standalone galleries, and the
 * photos uploaded onto events and projects (shown once consent is confirmed).
 */
export function collectAlbums({ galleries, events, experiences }: { galleries?: ContentBundle; events?: ContentBundle; experiences?: ContentBundle }): Album[] {
  const albums: Album[] = [];
  const add = (entry: PublicEntry, bundle: ContentBundle, kind: string, href: string, date: string, sort: number, coverRef?: unknown) => {
    const photos = galleryPhotos(entry, bundle).map((p) => ({ ...p, album: entry.title, albumHref: href }));
    if (!photos.length) return;
    const coverInfo = typeof coverRef === "string" ? bundle.media[coverRef] : undefined;
    const cover = coverInfo?.url ? { url: coverInfo.url, alt: coverInfo.alt || entry.title, focal: `${coverInfo.focalX ?? 50}% ${coverInfo.focalY ?? 50}%`, width: coverInfo.width, height: coverInfo.height } : photos[0];
    albums.push({ key: `${kind}-${entry.id}`, title: entry.title, href, kind, date, cover, count: photos.length, photos, sort });
  };
  for (const g of galleries?.items ?? []) add(g, galleries!, "Gallery", `/gallery/${g.slug}`, [formatDate(g.data.date), str(g.data.location)].filter(Boolean).join(" · "), Number(g.data.date ?? 0) || g.updatedAt);
  for (const e of events?.items ?? []) if (e.data.photoConsent === true) add(e, events!, "Event", `/events/${e.slug}#photos`, formatDate(e.data.startsAt), Number(e.data.startsAt ?? 0), e.data.coverImage);
  for (const x of experiences?.items ?? []) if (x.data.photoConsent === true) add(x, experiences!, "Project", `/experiences/${x.slug}#photos`, str(x.data.date), x.updatedAt, x.data.coverImage);
  return albums.sort((a, b) => b.sort - a.sort);
}

/** Album cards: a full-bleed cover, the title over it, and a strip of three more photos. */
export function PhotoAlbums({ albums, limit }: { albums: Album[]; limit?: number }) {
  const shown = limit ? albums.slice(0, limit) : albums;
  return <div className="album-grid">
    {shown.map((album) => <Link className="album-card" key={album.key} href={album.href}>
      <span className="album-cover">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {album.cover && <img src={album.cover.url} alt="" loading="lazy" decoding="async" style={{ objectPosition: album.cover.focal }} />}
        <span className="album-count">{album.count} {album.count === 1 ? "photo" : "photos"}</span>
        <span className="album-copy">
          <span className="album-kind">{[album.kind, album.date].filter(Boolean).join(" · ")}</span>
          <span className="album-title"><Md text={album.title} /></span>
        </span>
      </span>
      {album.photos.length > 1 && <span className="album-strip" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {album.photos.slice(1, 4).map((p, i) => <img key={i} src={p.url} alt="" loading="lazy" decoding="async" style={{ objectPosition: p.focal }} />)}
        <span className="album-open">Open album →</span>
      </span>}
    </Link>)}
  </div>;
}
