import Link from "next/link";
import PageFrame from "../page-frame";
import { getCollection, pageMetadata, str } from "../cms-data";
import { JsonLd, Md } from "../cms-render";
import { FAQ_TOPICS } from "../../../convex/collections";

export function generateMetadata() {
  return pageMetadata("faqs", { title: "FAQs | The Gathering & Co.", description: "Answers to common questions about our events, registrations, partnerships and working with us." });
}

export default async function FaqsPage() {
  const faqs = await getCollection("faqs");
  const topics = FAQ_TOPICS.filter((topic) => faqs.items.some((item) => str(item.data.topic) === topic));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.items.map((item) => ({ "@type": "Question", name: item.title, acceptedAnswer: { "@type": "Answer", text: str(item.data.answer) } })),
  };
  return <PageFrame pageKey="faqs" section="FAQs" title={<>Good<br /><em>questions.</em></>} description="Answers to what people most often ask us." hideVisuals>
    {faqs.items.length > 0 && <JsonLd data={jsonLd} />}
    {topics.length ? <div className="cms-faq-layout">
      <nav className="cms-faq-nav" aria-label="FAQ topics">{topics.map((topic) => <a key={topic} href={`#${topic.toLowerCase().replace(/[^a-z]+/g, "-")}`}><Md text={topic} /></a>)}</nav>
      <div>{topics.map((topic) => <section key={topic} id={topic.toLowerCase().replace(/[^a-z]+/g, "-")} className="cms-faq-group"><h2><Md text={topic} /></h2>{faqs.items.filter((item) => str(item.data.topic) === topic).map((item) => <details key={item.id} className="cms-faq"><summary><Md text={item.title} /></summary><p><Md text={str(item.data.answer)} /></p></details>)}</section>)}</div>
    </div> : <div className="cms-empty"><p>Questions and answers will appear here.</p></div>}
    <section className="route-banner"><p className="eyebrow">Still wondering?</p><h2>Ask us<br /><em>directly.</em></h2><Link className="button button-light" href="/contact">Contact us</Link></section>
  </PageFrame>;
}
