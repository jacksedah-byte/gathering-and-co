import Link from "next/link";
import PageFrame from "../page-frame";
import { getCollection, pageMetadata, str } from "../cms-data";
import { CmsImage } from "../cms-render";

export function generateMetadata() {
  return pageMetadata("platforms", { title: "Platforms | The Gathering & Co.", description: "Original event concepts from The Gathering & Co., built around subjects and communities with room to grow." });
}


export default async function PlatformsPage() {
  const platforms = await getCollection("platforms");
  return <PageFrame pageKey="platforms" section="Our Platforms" title={<>Gatherings people<br />can <em>return to.</em></>} description="Alongside commissioned projects, we are developing original event concepts around subjects and communities with room to grow.">
    <section className="route-intro-grid" data-motion="rise"><p className="route-large-copy">Some gatherings begin with a client&apos;s objective. Others begin with an idea we believe deserves a room of its own.</p><div><h2>Our own gatherings.</h2><p>Alongside client work, we are building platforms of our own: a flagship summit, a night of candid stories about failure, and an ideas event on climate action. Each is in development, and partners who join early can help shape them.</p><p>We will announce dates here as they are confirmed.</p></div></section>
    <section className="platform-editorial-list">{platforms.items.map((platform, index) => { const number = String(index + 1).padStart(2, "0"); return <article className="platform-feature" key={platform.slug} data-motion="rise"><div className="platform-feature-number">{number}</div><div className="platform-feature-copy"><span className="route-status">{str(platform.data.state)}</span><p className="eyebrow">{str(platform.data.theme)}</p><h2>{platform.title}</h2><p>{str(platform.data.description)}</p><Link className="text-link" href={`/platforms/${platform.slug}`}>Explore the concept <span aria-hidden="true">↗</span></Link></div><div className={`platform-art platform-art-${String((index % 3) + 1).padStart(2, "0")}`} aria-hidden="true">{platform.data.image ? <CmsImage className="platform-art-image" media={platforms.media} reference={platform.data.image} alt="" /> : <span>{number}</span>}</div></article>; })}</section>
    <section className="route-banner"><p className="eyebrow">Build with us</p><h2>A good idea gets stronger<br />when more people are <em>part of it.</em></h2><p>We are looking for partners, speakers and hosts for each platform. Talk to our Head of Partnerships &amp; Sponsorships about getting involved.</p><Link className="button button-light" href="/partnerships">Explore partnership <span aria-hidden="true">↗</span></Link></section>
  </PageFrame>;
}
