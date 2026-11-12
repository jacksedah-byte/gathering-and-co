import Link from "next/link";
import PageFrame from "../page-frame";
import { getCollection, pageMetadata, str } from "../cms-data";
import { CmsImage, formatDate } from "../cms-render";

export function generateMetadata() {
  return pageMetadata("gallery", { title: "Gallery | The Gathering & Co.", description: "Photographs from gatherings, convenings and experiences, published with the consent of the people in them." });
}

export default async function GalleryPage() {
  const [galleries, experiences] = await Promise.all([getCollection("galleries"), getCollection("experiences")]);
  return <PageFrame pageKey="gallery" section="Gallery" title={<>Moments from<br />the <em>room.</em></>} description="Photographs from gatherings and experiences, published with the consent of the people in them." hideVisuals>
    {galleries.items.length ? <div className="cms-card-grid cms-card-grid-wide">{galleries.items.map((gallery) => {
      const photos = Array.isArray(gallery.data.photos) ? (gallery.data.photos as { image?: string }[]) : [];
      return <Link className="cms-card cms-gallery-card" key={gallery.id} href={`/gallery/${gallery.slug}`}>
        {photos[0]?.image ? <CmsImage className="cms-card-image" media={galleries.media} reference={photos[0].image} alt="" /> : <span className="cms-card-image cms-card-image-empty" aria-hidden="true">▦</span>}
        <p className="eyebrow">{[formatDate(gallery.data.date), str(gallery.data.location)].filter(Boolean).join(" · ")}</p>
        <h3>{gallery.title}</h3>
        <p className="cms-muted">{photos.length} {photos.length === 1 ? "photo" : "photos"}</p>
      </Link>;
    })}</div> : <div className="cms-empty"><p>Photo albums from our gatherings are being added. Each project page also has its own photos from the day.</p></div>}
    <section className="cms-list-section"><div className="cms-section-heading"><p className="eyebrow">Browse by project</p><h2>Our gatherings</h2></div>
      <div className="info-grid info-grid-2">{experiences.items.map((item, index) => <Link className="info-card" key={item.id} href={`/experiences/${item.slug}`}><span className="info-index">{String(index + 1).padStart(2, "0")}</span><h3>{item.title}</h3><p>{str(item.data.description)}</p><span className="info-more">View project and photos <span aria-hidden="true">↗</span></span></Link>)}</div>
    </section>
  </PageFrame>;
}
