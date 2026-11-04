import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageFrame from "../../page-frame";

const serviceData = {
  "event-strategy": { title: "Event Strategy & Concept Development", lead: "We help turn an idea, objective or institutional priority into a considered event concept.", scope: ["Event concept development", "Event positioning and objectives", "Audience identification", "Format selection", "Event naming and thematic development", "Programme architecture", "Audience journey planning", "Creative direction", "Event experience design", "Strategic planning and advisory"], formats: "Early-stage event concepts · New event platforms · Institutional priorities · Organisation-wide convenings" },
  "conferences-and-convenings": { title: "Conferences & Convenings", lead: "We develop and coordinate gatherings that bring people, institutions and perspectives together around important subjects and opportunities for collaboration.", scope: ["International, corporate and academic conferences", "Youth summits and leadership forums", "Policy dialogues and stakeholder consultations", "Innovation forums and institutional convenings", "Public lectures and roundtables", "Workshops and masterclasses", "Programme coordination", "Speaker and participant coordination"], formats: "Conferences · Summits · Forums · Dialogues · Consultations · Roundtables · Workshops" },
  "event-management-and-production": { title: "Event Management & Production", lead: "We coordinate the people, planning and operational requirements needed to deliver a considered gathering.", scope: ["Project planning and event coordination", "Production schedules", "Venue and supplier coordination", "Technical production coordination with specialists", "Guest and speaker coordination", "Stage and programme coordination", "Event-day management", "Logistics and operational oversight"], formats: "Conferences · Launches · Forums · Summits · Workshops · Brand experiences" },
  "brand-experiences": { title: "Brand Experiences & Activations", lead: "We create experiences that enable organisations to connect with people in purposeful and memorable ways.", scope: ["Product launches", "Brand activations", "Experiential marketing events", "Corporate experiences", "Public engagement events", "Creative showcases", "Networking experiences", "Brand-led gatherings"], formats: "Launches · Activations · Showcases · Corporate events · Public experiences" },
  "partnerships-and-community": { title: "Partnerships & Community Engagement", lead: "We support relationships and collaborative opportunities that strengthen events and the communities around them.", scope: ["Partnership strategy", "Sponsorship development", "Institutional and community engagement", "Stakeholder coordination", "Partner relationship management", "Collaborative event development", "Partnership fulfilment coordination"], formats: "Strategic partnerships · Sponsorship · Institutional collaboration · Community engagement" },
  "event-communications": { title: "Event Communications & Content", lead: "We support the communications and documentation of events before, during and after they happen.", scope: ["Event communications planning", "Event branding coordination", "Social media and campaign coordination", "Event copywriting", "Digital content coordination", "Live event communications", "Event documentation", "Post-event communications and reporting"], formats: "Conference communications · Campaigns · Live coverage · Event documentation · Post-event reports" },
} as const;

type ServiceSlug = keyof typeof serviceData;

export function generateStaticParams() {
  return Object.keys(serviceData).map((service) => ({ service }));
}

export async function generateMetadata({ params }: { params: Promise<{ service: string }> }) {
  const { service } = await params;
  const item = serviceData[service as ServiceSlug];
  return item ? { title: `${item.title} | The Gathering & Co.`, description: item.lead } : {};
}

function ServiceLoading() {
  return <main className="route-loading" aria-busy="true"><span className="reference-kicker">Loading service</span></main>;
}

export default function ServiceDetailPage({ params }: { params: Promise<{ service: string }> }) {
  return <Suspense fallback={<ServiceLoading />}><ServiceDetailContent params={params} /></Suspense>;
}

async function ServiceDetailContent({ params }: { params: Promise<{ service: string }> }) {
  const { service } = await params;
  const item = serviceData[service as ServiceSlug];
  if (!item) notFound();
  return <PageFrame pageKey={`what-we-do/${service}`} section="What We Do · Service" title={<>{item.title}<em>.</em></>} description={item.lead}>
    <div className="service-detail-layout"><section><p className="eyebrow">What this involves</p><p className="route-large-copy">Start with the reason. Shape the gathering around the people, context and outcomes that matter.</p><p className="service-qualification">The scope is agreed around each engagement. Specialist production requirements are coordinated with appropriate partners where needed.</p><div className="detail-capabilities"><h2>Capabilities</h2>{item.scope.map((capability, index) => <div className="detail-capability" key={capability}><span>0{index + 1}</span><p>{capability}</p></div>)}</div></section><aside className="service-detail-aside"><p className="eyebrow">Relevant formats</p><p>{item.formats}</p><div className="aside-rule"/><p className="eyebrow">The approach</p><p>Discover the objective, conceptualise the format, design the journey, coordinate the moving parts, produce with care and extend what the gathering makes possible.</p><Link className="button button-dark" href="/start-a-project">Discuss this service <span aria-hidden="true">↗</span></Link></aside></div>
    <div className="service-next"><span className="eyebrow">Related work</span><p>Selected experience is attributed to the founder&apos;s previous work and is not presented as company-commissioned delivery.</p><Link className="text-link" href="/experiences">View selected experience <span aria-hidden="true">↗</span></Link></div>
  </PageFrame>;
}
