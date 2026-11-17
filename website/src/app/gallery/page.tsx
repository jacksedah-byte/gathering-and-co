import Link from "next/link";
import PageFrame from "../page-frame";
import { getCollection, pageMetadata, str } from "../cms-data";
import { collectAlbums, PhotoAlbums } from "../photo-albums";
import { Md } from "../cms-render";

export function generateMetadata() {
  return pageMetadata("gallery", { title: "Gallery | The Gathering & Co.", description: "Photographs from gatherings, convenings and experiences, published with the consent of the people in them." });
}

export default async function GalleryPage() {
  const [galleries, experiences, events] = await Promise.all([getCollection("galleries"), getCollection("experiences"), getCollection("events")]);
  const albums = collectAlbums({ galleries, events, experiences });
  return <PageFrame pageKey="gallery" section="Gallery" title={<>Moments from<br />the <em>room.</em></>} description="Photographs from gatherings and experiences, published with the consent of the people in them." hideVisuals>
    {albums.length ? <PhotoAlbums albums={albums} /> : <div className="cms-empty"><p>Photo albums from our gatherings are being added. Each project page also has its own photos from the day.</p></div>}
    <section className="cms-list-section"><div className="cms-section-heading"><p className="eyebrow">Browse by project</p><h2>Our gatherings</h2></div>
      <div className="info-grid info-grid-2">{experiences.items.map((item, index) => <Link className="info-card" key={item.id} href={`/experiences/${item.slug}`}><span className="info-index">{String(index + 1).padStart(2, "0")}</span><h3><Md text={item.title} /></h3><p>{str(item.data.description)}</p><span className="info-more">View project and photos</span></Link>)}</div>
    </section>
  </PageFrame>;
}
