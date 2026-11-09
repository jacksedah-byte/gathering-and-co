import Link from "next/link";
import PageFrame from "../page-frame";
import { getCollection, pageMetadata, refList, str } from "../cms-data";
import { CmsImage, formatDate } from "../cms-render";
import { readingMinutes } from "../entry-views";
import { INSIGHT_CATEGORIES } from "../../../convex/collections";

export function generateMetadata() {
  return pageMetadata("insights", { title: "Insights | The Gathering & Co.", description: "Reflections and perspectives on purposeful gatherings, convenings and experiences." });
}

export default async function InsightsPage() {
  const insights = await getCollection("insights");
  const counts = new Map<string, number>();
  for (const article of insights.items) counts.set(str(article.data.category), (counts.get(str(article.data.category)) ?? 0) + 1);
  const [lead, ...rest] = insights.items;
  return <PageFrame pageKey="insights" section="Insights" title={<>Ideas worth<br /><em>carrying forward.</em></>} description="Reflections on the art of gathering, the design of experiences and the value of bringing people together." hideVisuals={insights.items.length > 0}>
    <section className="insights-intro"><p className="route-large-copy">A gathering should leave something behind. This journal makes room for the ideas, questions and lessons worth carrying forward.</p><p>Only approved, published articles appear here. No sample or invented editorial content is presented as company writing.</p></section>
    {lead ? <>
      <Link className="cms-article-lead" href={`/insights/${lead.slug}`}>
        {lead.data.coverImage ? <CmsImage className="cms-article-lead-image" media={insights.media} reference={lead.data.coverImage} alt="" priority /> : <span className="cms-article-lead-mark" aria-hidden="true">✳</span>}
        <div><p className="eyebrow">{str(lead.data.category)} · {formatDate(lead.data.publishedOn)}</p><h2>{lead.title}</h2><p>{str(lead.data.excerpt)}</p><span className="text-link">Read the article <span aria-hidden="true">↗</span></span></div>
      </Link>
      {rest.length > 0 && <div className="cms-card-grid">{rest.map((article) => {
        const author = refList(insights, article.data.author)[0];
        return <Link className="cms-card" key={article.id} href={`/insights/${article.slug}`}>
          {article.data.coverImage ? <CmsImage className="cms-card-image" media={insights.media} reference={article.data.coverImage} alt="" /> : <span className="cms-card-image cms-card-image-empty" aria-hidden="true">✳</span>}
          <p className="eyebrow">{str(article.data.category)}</p>
          <h3>{article.title}</h3>
          <p>{str(article.data.excerpt)}</p>
          <p className="cms-muted">{[formatDate(article.data.publishedOn, "short"), `${readingMinutes(str(article.data.body))} min read`, author?.title].filter(Boolean).join(" · ")}</p>
        </Link>;
      })}</div>}
    </> : <section className="empty-editorial"><span className="editorial-mark" aria-hidden="true">✳</span><p className="eyebrow">The journal is being prepared</p><h2>Good thoughts take<br />time to <em>gather.</em></h2><p>Published articles will appear here when ready.</p><Link className="text-link" href="/contact">Share a thought with us <span aria-hidden="true">↗</span></Link></section>}
    <div className="insight-category-list">{INSIGHT_CATEGORIES.map((category, index) => <div key={category}><span>{String(index + 1).padStart(2, "0")}</span><h2>{category}</h2><span aria-label={`${counts.get(category) ?? 0} articles`}>{counts.get(category) ?? 0}</span></div>)}</div>
  </PageFrame>;
}
