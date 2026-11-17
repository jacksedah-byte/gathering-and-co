import { Suspense } from "react";
import { notFound } from "next/navigation";
import PageFrame from "../../page-frame";
import { entryMetadata, getEntry, slugParams, str } from "../../cms-data";
import { ArticleView, heroFor } from "../../entry-views";
import { Md } from "../../cms-render";

type Params = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await slugParams("insights")).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Params) {
  const { slug } = await params;
  const { item: entry, media } = await getEntry("insights", slug);
  return entry ? entryMetadata(entry, media, { path: `/insights/${entry.slug}`, titleSuffix: "Insights | The Gathering & Co.", description: str(entry.data.excerpt) }) : {};
}

function Loading() {
  return <main className="route-loading" aria-busy="true"><span className="reference-kicker">Loading article</span></main>;
}

export default function Page({ params }: Params) {
  return <Suspense fallback={<Loading />}><Content params={params} /></Suspense>;
}

async function Content({ params }: Params) {
  const { slug } = await params;
  const bundle = await getEntry("insights", slug);
  const entry = bundle.item;
  if (!entry) notFound();
  return <PageFrame pageKey={`insights/${entry.slug}`} section={`Insights · ${str(entry.data.category)}`} title={<><Md text={entry.title} /><em>.</em></>} description={str(entry.data.excerpt)} hideVisuals={true} {...heroFor(entry, bundle)}>
    <ArticleView entry={entry} bundle={bundle} />
  </PageFrame>;
}
