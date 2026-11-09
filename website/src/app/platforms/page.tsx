import Link from "next/link";
import PageFrame from "../page-frame";

export const metadata = { title: "Platforms | The Gathering & Co.", description: "Original event concepts from The Gathering & Co., built around subjects and communities with room to grow." };

const platforms = [
  { slug: "fuckup-nights-nairobi", number: "01", name: "FuckUp Nights Nairobi", state: "In development · Subject to licensing", theme: "Failure, resilience & learning", description: "A proposed gathering for entrepreneurs, professionals and creatives to share the things that did not go to plan, and what they learned." },
  { slug: "tedx-countdown", number: "02", name: "TEDx Countdown", state: "Proposed · Subject to permissions", theme: "Climate, ideas & action", description: "A climate-focused convening concept exploring innovation, policy, sustainability and the future. No authorisation or official affiliation is implied." },
  { slug: "the-gathering-summit", number: "03", name: "The Gathering Summit", state: "In development · Proposed concept", theme: "Ideas · People · Systems · Futures", description: "A proposed flagship convening for people working across institutions, enterprise, leadership and the future." },
];

export default function PlatformsPage() {
  return <PageFrame pageKey="platforms" section="Our Platforms" title={<>Gatherings people<br />can <em>return to.</em></>} description="Alongside commissioned projects, we are developing original event concepts around subjects and communities with room to grow.">
    <section className="route-intro-grid" data-motion="rise"><p className="route-large-copy">Some gatherings begin with a client&apos;s objective. Others begin with an idea we believe deserves a room of its own.</p><div><h2>Concepts, not claims.</h2><p>Each platform below is presented with its current development status. None is described as launched, licensed or recurring unless that changes and is verified.</p></div></section>
    <section className="platform-editorial-list">{platforms.map((platform) => <article className="platform-feature" key={platform.slug} data-motion="rise"><div className="platform-feature-number">{platform.number}</div><div className="platform-feature-copy"><span className="route-status">{platform.state}</span><p className="eyebrow">{platform.theme}</p><h2>{platform.name}</h2><p>{platform.description}</p><Link className="text-link" href={`/platforms/${platform.slug}`}>Explore the concept <span aria-hidden="true">↗</span></Link></div><div className={`platform-art platform-art-${platform.number}`} aria-hidden="true"><span>{platform.number}</span></div></article>)}</section>
    <section className="route-banner"><p className="eyebrow">Build with us</p><h2>A good idea gets stronger<br />when more people are <em>part of it.</em></h2><p>Partnership conversations are welcome as concepts develop.</p><Link className="button button-light" href="/partnerships">Explore partnership <span aria-hidden="true">↗</span></Link></section>
  </PageFrame>;
}
