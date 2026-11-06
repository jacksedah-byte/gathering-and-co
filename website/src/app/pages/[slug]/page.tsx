"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useParams } from "next/navigation";
import { SiteFooter, SiteHeader } from "../../site-chrome";
import ScrollScenes from "../../scroll-scenes";
import { useCmsPage } from "../../use-cms-page";
import CmsPageBuilder from "../../cms-page-builder";
import { safeCmsHref } from "../../cms-content";
import { useCmsMediaUrl } from "../../cms-media";

function CmsCreatedPageInner() {
  const { slug } = useParams<{ slug: string }>();
  const content = useCmsPage(`pages/${slug}`);
  const heroImage = useCmsMediaUrl(content?.status === "Published" ? content.image : undefined);
  const primaryActionUrl = safeCmsHref(content?.primaryActionUrl ?? "");
  const secondaryActionUrl = safeCmsHref(content?.secondaryActionUrl ?? "");

  return <>
    <SiteHeader />
    <main className="route-main">
      {content?.status === "Published" ? <>
        <section className={`route-hero ${heroImage ? "route-hero-media" : "route-hero-paper"}`}>
          {heroImage && <div className="cms-page-hero-photo" role="img" aria-label={`${content.title} hero image`} style={{ backgroundImage: `linear-gradient(90deg, rgba(20,35,30,.82), rgba(20,35,30,.22)), url("${heroImage}")` }} />}
          <p className="eyebrow">{content.heroEyebrow || "The Gathering & Co."}</p>
          <h1>{content.title}</h1>
          {content.lead && <p>{content.lead}</p>}
          {(content.primaryActionLabel && primaryActionUrl || content.secondaryActionLabel && secondaryActionUrl) && <div className="reference-actions">{content.primaryActionLabel && primaryActionUrl && <Link className="reference-pill" href={primaryActionUrl}>{content.primaryActionLabel}<span aria-hidden="true">↗</span></Link>}{content.secondaryActionLabel && secondaryActionUrl && <Link className="reference-text-link" href={secondaryActionUrl}>{content.secondaryActionLabel}<span aria-hidden="true">↗</span></Link>}</div>}
          {!!content.heroProofPoints?.filter(Boolean).length && <div className="reference-proof">{content.heroProofPoints.filter(Boolean).map((point, index) => <span key={`${point}-${index}`}><b>{String(index + 1).padStart(2, "0")}</b> {point}</span>)}</div>}
          {(content.heroCaptionOne || content.heroCaptionTwo) && <div className="route-hero-caption">{content.heroCaptionOne && <span>{content.heroCaptionOne}</span>}{content.heroCaptionTwo && <span>{content.heroCaptionTwo}</span>}</div>}
          {(content.heroBottomLeft || content.heroBottomRight) && <div className="route-hero-bottom-label"><span>{content.heroBottomLeft}</span><span>{content.heroBottomRight}</span></div>}
        </section>
        {content.replaceDefaultSections ? <CmsPageBuilder sections={content.sections ?? []} /> : <>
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
