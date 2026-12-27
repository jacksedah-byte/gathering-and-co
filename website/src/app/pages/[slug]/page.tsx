"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useParams } from "next/navigation";
import { SiteFooter, SiteHeader } from "../../site-chrome";
import ScrollScenes from "../../scroll-scenes";
import SitePolish from "../../site-polish";
import { useCmsPage } from "../../use-cms-page";
import CmsPageBuilder from "../../cms-page-builder";
import { safeCmsHref } from "../../cms-content";
import { useCmsMediaUrl } from "../../cms-media";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { isConvexConfigured } from "../../cms-runtime-provider";
import { Md } from "../../cms-render";

function CmsCreatedPageInner() {
  const { slug } = useParams<{ slug: string }>();
  const content = useCmsPage(`pages/${slug}`);
  const remote = useQuery(api.cms.getPublishedPage, isConvexConfigured ? { slug: `pages/${slug}` } : "skip");
  const loading = !content && isConvexConfigured && remote === undefined;
  const heroImage = useCmsMediaUrl(content?.status === "Published" ? content.image : undefined);
  const primaryActionUrl = safeCmsHref(content?.primaryActionUrl ?? "");
  const secondaryActionUrl = safeCmsHref(content?.secondaryActionUrl ?? "");

  return <>
    <SiteHeader />
    <main id="main-content" tabIndex={-1} className="route-main">
      {content?.status === "Published" ? <>
        <section className={`route-hero ${heroImage ? "route-hero-media" : "route-hero-paper"}`}>
          {heroImage && <div className="cms-page-hero-photo" role="img" aria-label={`${content.title} hero image`} style={{ backgroundImage: `linear-gradient(90deg, rgba(20,35,30,.82), rgba(20,35,30,.22)), url("${heroImage}")` }} />}
          <p className="eyebrow"><Md text={content.heroEyebrow || "The Gathering & Co."} /></p>
          <h1><Md text={content.title} /></h1>
          {content.lead && <p><Md text={content.lead} /></p>}
          {(content.primaryActionLabel && primaryActionUrl || content.secondaryActionLabel && secondaryActionUrl) && <div className="reference-actions">{content.primaryActionLabel && primaryActionUrl && <Link className="reference-pill" href={primaryActionUrl}><Md text={content.primaryActionLabel} /></Link>}{content.secondaryActionLabel && secondaryActionUrl && <Link className="reference-text-link" href={secondaryActionUrl}><Md text={content.secondaryActionLabel} /></Link>}</div>}
          {!!content.heroProofPoints?.filter(Boolean).length && <div className="reference-proof">{content.heroProofPoints.filter(Boolean).map((point, index) => <span key={`${point}-${index}`}><b>{String(index + 1).padStart(2, "0")}</b> <Md text={point} /></span>)}</div>}
          {(content.heroCaptionOne || content.heroCaptionTwo) && <div className="route-hero-caption">{content.heroCaptionOne && <span><Md text={content.heroCaptionOne} /></span>}{content.heroCaptionTwo && <span><Md text={content.heroCaptionTwo} /></span>}</div>}
          {(content.heroBottomLeft || content.heroBottomRight) && <div className="route-hero-bottom-label"><span><Md text={content.heroBottomLeft} /></span><span><Md text={content.heroBottomRight} /></span></div>}
        </section>
        {content.replaceDefaultSections ? <CmsPageBuilder sections={content.sections ?? []} /> : <>
          <article className="route-body cms-page-body">{(content.body ?? "").split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => <p key={`${index}-${paragraph}`}><Md text={paragraph} /></p>)}</article>
        </>}
      </> : loading ? <section className="route-hero route-hero-paper" aria-busy="true" /> : <section className="route-hero route-hero-paper"><p className="eyebrow">Page not found</p><h1>This page isn&apos;t available.</h1><p>It may have been moved, or it hasn&apos;t been published yet.</p><Link className="reference-text-link" href="/">Back to the homepage</Link></section>}
    </main>
    <SiteFooter />
    <ScrollScenes />
    <SitePolish />
  </>;
}

export default function CmsCreatedPage() {
  return (
    <Suspense fallback={null}>
      <CmsCreatedPageInner />
    </Suspense>
  );
}
