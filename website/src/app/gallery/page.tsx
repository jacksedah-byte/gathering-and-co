import Link from "next/link";
import PageFrame from "../page-frame";
import { getCollection, pageMetadata } from "../cms-data";
import { collectAlbums, PhotoAlbums } from "../photo-albums";
import GalleryGrid, { PhotoWall } from "../gallery-grid";
import { Md } from "../cms-render";

export function generateMetadata() {
  return pageMetadata("gallery", { title: "Gallery | The Gathering & Co.", description: "Photographs from gatherings, convenings and experiences, published with the consent of the people in them." });
}

export default async function GalleryPage() {
  const [galleries, experiences, events] = await Promise.all([getCollection("galleries"), getCollection("experiences"), getCollection("events")]);
  const albums = collectAlbums({ galleries, events, experiences });
  const [featured, ...rest] = albums;
  const allPhotos = albums.flatMap((a) => a.photos);
  const titled = new Set(albums.map((a) => a.title));
  const comingSoon = experiences.items.filter((x) => !titled.has(x.title));

  return <PageFrame pageKey="gallery" section="Gallery" title={<>Moments from<br />the <em>room.</em></>} description="Photographs from gatherings and experiences, published with the consent of the people in them." hideVisuals>
    {!featured ? <div className="cms-empty"><p>Photo albums from our gatherings are being added. Each project page also has its own photos from the day.</p></div> : <>
      <section className="gallery-feature" aria-labelledby="gallery-feature-title">
        <div className="gallery-feature-head">
          <div>
            <p className="eyebrow">Latest album · {[featured.kind, featured.date].filter(Boolean).join(" · ")}</p>
            <h2 id="gallery-feature-title"><Md text={featured.title} /></h2>
            <p className="cms-muted">{featured.count} {featured.count === 1 ? "photo" : "photos"}. Select any photo to view it full screen.</p>
          </div>
          <Link className="reference-pill" href={featured.href}>Open the album</Link>
        </div>
        <GalleryGrid photos={featured.photos} variant="mosaic" label={`Photos from ${featured.title}`} />
      </section>

      {rest.length > 0 && <section className="cms-list-section">
        <div className="cms-section-heading"><p className="eyebrow">Albums</p><h2>More from our gatherings</h2></div>
        <PhotoAlbums albums={rest} />
      </section>}

      {allPhotos.length > 5 && <section className="cms-list-section" id="all-photos">
        <div className="cms-section-heading"><p className="eyebrow">Every photo</p><h2>The whole room</h2></div>
        <PhotoWall photos={allPhotos} albums={albums.map((a) => a.title)} />
      </section>}
    </>}

    {comingSoon.length > 0 && <aside className="gallery-soon">
      <p className="eyebrow">Photos on the way</p>
      <p>Albums from {comingSoon.map((x, i) => <span key={x.id}>{i > 0 && (i === comingSoon.length - 1 ? " and " : ", ")}<Link href={`/experiences/${x.slug}`}><Md text={x.title} /></Link></span>)} are being prepared.</p>
    </aside>}
    <p className="cms-muted cms-gallery-note">If you appear in a photo and would like it removed, <Link href="/contact">let us know</Link>.</p>
  </PageFrame>;
}
