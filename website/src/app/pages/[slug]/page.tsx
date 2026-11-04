"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useParams } from "next/navigation";
import { SiteFooter, SiteHeader } from "../../site-chrome";
import ScrollScenes from "../../scroll-scenes";
import { useCmsPage } from "../../use-cms-page";
import CmsPageBuilder from "../../cms-page-builder";

function CmsCreatedPageInner() {
  const { slug } = useParams<{ slug: string }>();
  const content = useCmsPage(`pages/${slug}`);

  return <>
    <SiteHeader />
    <main className="route-main">
      {content?.status === "Published" ? <>
        <section className="route-hero route-hero-paper"><p className="eyebrow">The Gathering & Co.</p><h1>{content.title}</h1>{content.lead && <p>{content.lead}</p>}</section>
        {content.replaceDefaultSections ? <CmsPageBuilder sections={content.sections ?? []} /> : <>
          {content.image && <div className="cms-page-image" role="img" aria-label={`${content.title} image`} style={{ backgroundImage: `url("${content.image}")` }} />}
          <article className="route-body cms-page-body">{(content.body ?? "").split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => <p key={`${index}-${paragraph}`}>{paragraph}</p>)}</article>
        </>}
      </> : <section className="route-hero route-hero-paper"><p className="eyebrow">Page preview</p><h1>This page is not published.</h1><p>Publish it in the local admin preview to view its content in this browser.</p><Link className="reference-text-link" href="/admin">Open CMS preview <span aria-hidden="true">↗</span></Link></section>}
    </main>
    <SiteFooter />
    <ScrollScenes />
  </>;
}

export default function CmsCreatedPage() {
  return (
    <Suspense fallback={null}>
      <CmsCreatedPageInner />
    </Suspense>
  );
}
