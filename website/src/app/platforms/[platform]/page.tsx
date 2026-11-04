import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageFrame from "../../page-frame";

const platformData = {
  "fuckup-nights-nairobi": { title: "FuckUp Nights Nairobi", state: "In development · Subject to licensing and chapter arrangements", lead: "A proposed gathering centred on failure, entrepreneurship, professional setbacks, resilience and learning.", themes: ["Live storytelling", "Founder conversations", "Panel discussions", "Audience interaction", "Community networking"], note: "This is a concept only. It is not presented as an officially licensed or operating chapter." },
  "tedx-countdown": { title: "TEDx Countdown", state: "Proposed · Subject to permissions and licensing", lead: "A climate-focused convening concept exploring climate action, innovation, sustainability and the future.", themes: ["Climate innovation", "Climate policy", "Energy transitions", "Cities and sustainability", "Food systems", "Youth-led climate solutions"], note: "No official TED or Countdown branding, affiliation or authorisation is implied." },
  "the-gathering-summit": { title: "The Gathering Summit", state: "In development · Proposed platform", lead: "Ideas. People. Systems. Futures. A proposed flagship convening across leadership, institutions, enterprise and human futures.", themes: ["Power Room · Leadership, governance and institutions", "Intelligence Room · Technology, research and emerging ideas", "Enterprise Room · Business, investment and opportunity", "Human Futures Room · Society, culture and communities"], note: "These are proposed programme spaces, not established event editions. No edition date is confirmed." },
} as const;

type PlatformSlug = keyof typeof platformData;

export function generateStaticParams() {
  return Object.keys(platformData).map((platform) => ({ platform }));
}

export async function generateMetadata({ params }: { params: Promise<{ platform: string }> }) {
  const { platform } = await params;
  const item = platformData[platform as PlatformSlug];
  return item ? { title: `${item.title} | The Gathering & Co.`, description: item.lead } : {};
}

function PlatformLoading() {
  return <main className="route-loading" aria-busy="true"><span className="reference-kicker">Loading platform</span></main>;
}

export default function PlatformDetailPage({ params }: { params: Promise<{ platform: string }> }) {
  return <Suspense fallback={<PlatformLoading />}><PlatformDetailContent params={params} /></Suspense>;
}

async function PlatformDetailContent({ params }: { params: Promise<{ platform: string }> }) {
  const { platform } = await params;
  const item = platformData[platform as PlatformSlug];
  if (!item) notFound();
  return <PageFrame pageKey={`platforms/${platform}`} section="Our Platforms · Concept" variant="terracotta" title={<>{item.title}<em>.</em></>} description={item.lead}>
    <div className="platform-detail-grid"><div><span className="route-status">{item.state}</span><p className="route-large-copy">A platform begins with a subject, a community and a reason to return.</p><p>{item.note}</p></div><aside><p className="eyebrow">Possible programme themes</p>{item.themes.map((theme, index) => <div className="detail-capability" key={theme}><span>0{index + 1}</span><p>{theme}</p></div>)}</aside></div>
    <section className="route-banner"><p className="eyebrow">Take part in the conversation</p><h2>Interested in helping<br />shape this <em>platform?</em></h2><p>Partnership, sponsorship and collaboration proposals can be shared through our partnerships route.</p><Link className="button button-light" href="/partnerships">Start a partnership enquiry <span aria-hidden="true">↗</span></Link></section>
  </PageFrame>;
}
