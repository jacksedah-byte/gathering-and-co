import Link from "next/link";
import PageFrame from "../page-frame";

export const metadata = { title: "Insights | The Gathering & Co.", description: "Reflections and perspectives on purposeful gatherings, convenings and experiences." };

const categories = ["The Art of Gathering", "Event Strategy & Design", "Conferences & Convenings", "People & Experiences", "Partnerships & Communities", "Behind the Gathering", "Ideas & Perspectives", "Company News"];

export default function InsightsPage() {
  return <PageFrame pageKey="insights" section="Insights" title={<>Ideas worth<br /><em>carrying forward.</em></>} description="Reflections on the art of gathering, the design of experiences and the value of bringing people together.">
    <section className="insights-intro"><p className="route-large-copy">A gathering should leave something behind. This journal will make room for the ideas, questions and lessons worth carrying forward.</p><p>Only approved, published articles will appear here. No sample or invented editorial content is presented as company writing.</p></section>
    <div className="insight-category-list">{categories.map((category, index) => <div key={category}><span>0{index + 1}</span><h2>{category}</h2><span aria-hidden="true">↗</span></div>)}</div>
    <section className="empty-editorial"><span className="editorial-mark" aria-hidden="true">✳</span><p className="eyebrow">The journal is being prepared</p><h2>Good thoughts take<br />time to <em>gather.</em></h2><p>Published articles will appear here when ready.</p><Link className="text-link" href="/contact">Share a thought with us <span aria-hidden="true">↗</span></Link></section>
  </PageFrame>;
}
