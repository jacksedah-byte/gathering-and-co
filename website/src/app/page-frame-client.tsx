"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "./site-chrome";
import ScrollScenes from "./scroll-scenes";
import SitePolish from "./site-polish";
import { useCmsPage } from "./use-cms-page";
import CmsPageBuilder from "./cms-page-builder";
import { safeCmsHref } from "./cms-content";
import { useCmsMediaUrl } from "./cms-media";
import { BookCallLink } from "./contact-links";
import { AnimatedIcon } from "./animated-icons";
import BrandWatermark from "./brand-watermark";
import { Md } from "./cms-render";

export type PageFrameProps = {
  section: string;
  title: ReactNode;
  description: string;
  children: ReactNode;
  pageKey: string;
  variant?: "forest" | "terracotta" | "paper";
  /** A real photo for this page (from the CMS item), used before the illustrative default. */
  heroImage?: string;
  heroImageAlt?: string;
  /** Hide the illustrative photo and video placeholders below the content. */
  hideVisuals?: boolean;
  /** Small banner above the hero, e.g. for draft previews. */
  notice?: ReactNode;
  /** Leave out the hero buttons, e.g. on the thank-you page. */
  hideActions?: boolean;
};


/** The built-in hero photos, used until a page has its own in the CMS (Hero images). */
export const pageHeroImages: Record<string, string> = {
  "our-story": "https://images.unsplash.com/photo-1638957835514-224c57ffe617?auto=format&fit=crop&w=2000&q=85",
  "our-team": "https://images.unsplash.com/photo-1787767296743-b59cbed3809d?auto=format&fit=crop&w=2000&q=85",
  "what-we-do": "https://images.unsplash.com/photo-1638957835514-224c57ffe617?auto=format&fit=crop&w=2000&q=85",
  experiences: "https://images.unsplash.com/photo-1638957835514-224c57ffe617?auto=format&fit=crop&w=2000&q=85",
  platforms: "https://images.unsplash.com/photo-1627662166825-a860471632e4?auto=format&fit=crop&w=2000&q=85",
  insights: "https://images.unsplash.com/photo-1787767296743-b59cbed3809d?auto=format&fit=crop&w=2000&q=85",
  contact: "https://images.unsplash.com/photo-1786772444593-63542e7d0618?auto=format&fit=crop&w=2000&q=85",
};

export function heroImageFor(pageKey: string) {
  const section = pageKey.split("/")[0];
  return pageHeroImages[section] ?? pageHeroImages[pageKey] ?? pageHeroImages["experiences"];
}


export default function PageFrame({ section, title, description, children, pageKey, heroImage, heroImageAlt, notice, hideActions }: PageFrameProps) {
  const cmsPage = useCmsPage(pageKey);
  const isPublished = cmsPage?.status === "Published";
  const publishedPage = isPublished ? cmsPage : undefined;
  // Collection detail pages (e.g. /events/summit) take their title, intro and photo from the
  // collection entry; an old page record may still add builder sections below.
  const isDetail = pageKey.includes("/") && !pageKey.startsWith("pages/");
  const heroPhoto = useCmsMediaUrl(isPublished && !(isDetail && heroImage) ? cmsPage.image : undefined);
  const pageTitle = isPublished && cmsPage.title && !isDetail ? cmsPage.title : title;
  const pageDescription = isPublished && cmsPage.lead && !isDetail ? cmsPage.lead : description;
  const heroProofPoints = publishedPage?.heroProofPoints?.filter(Boolean);
  const primaryActionUrl = safeCmsHref(publishedPage?.primaryActionUrl ?? "") || "/start-a-project";
  const secondaryActionUrl = safeCmsHref(publishedPage?.secondaryActionUrl ?? "") || "/contact";
  const paragraphs = isPublished && cmsPage.body ? cmsPage.body.split(/\n\s*\n/).filter(Boolean) : [];
  const sceneKey = publishedPage?.replaceDefaultSections
    ? `custom:${(publishedPage.sections ?? []).map((section) => section.id).join(",")}`
    : paragraphs.length > 0
      ? `body:${paragraphs.length}`
      : "default";
  const realPhoto = Boolean(heroPhoto || heroImage);

  return <div className={`reference-site reference-subpage reference-subpage-${pageKey.split("/")[0]}`}>
    <SiteHeader />
    {notice}
    <main id="main-content" tabIndex={-1}>
      <section className="reference-hero reference-subpage-hero" aria-labelledby="page-title">
        <div className="reference-hero-photo" role="img" aria-label={realPhoto ? heroImageAlt || `Photograph for ${section}` : "People at a gathering"} style={{ backgroundImage: `url("${heroPhoto || heroImage || heroImageFor(pageKey)}")` }} />
        <div className="reference-hero-shade" />
        <div className="reference-hero-copy" data-motion="rise">
          <p className="reference-kicker"><span className="live-dot" /> <Md text={publishedPage?.heroEyebrow || `${section} · The Gathering & Co.`} /></p>
          <h1 id="page-title">{typeof pageTitle === "string" ? <Md text={pageTitle} /> : pageTitle}</h1>
          <p className="reference-lead"><Md text={pageDescription} /></p>
                {!hideActions && <div className="reference-actions">
                  <Link className="reference-pill" href={primaryActionUrl}><Md text={publishedPage?.primaryActionLabel || "Start a project"} /></Link>
                  <BookCallLink />
                  <Link className="reference-text-link icon-trigger" href={secondaryActionUrl}><AnimatedIcon name="chat" /><span className="icon-label"><Md text={publishedPage?.secondaryActionLabel || "Ask us a question"} /></span></Link>
                </div>}
          <div className="reference-proof">{(heroProofPoints ?? ["Purpose before production", "People make the experience"]).map((point, index) => <span key={`${point}-${index}`}><b>{String(index + 1).padStart(2, "0")}</b> <Md text={point} /></span>)}</div>
        </div>
        <div className="hero-caption hero-caption-one"><span className="caption-wave"><i/><i/><i/><i/></span><span><Md text={publishedPage?.heroCaptionOne ?? "Every gathering begins with a reason."} /></span></div>
        <div className="hero-caption hero-caption-two"><span className="caption-wave"><i/><i/><i/><i/></span><span><Md text={publishedPage?.heroCaptionTwo ?? (realPhoto ? section : "People make the experience.")} /></span></div>
        <div className="hero-curves" aria-hidden="true"><i/><i/><i/></div>
        <div className="hero-bottom-label"><span><Md text={publishedPage?.heroBottomLeft ?? "GOOD THINGS HAPPEN WHEN PEOPLE COME TOGETHER"} /></span><span><Md text={publishedPage?.heroBottomRight ?? "NAIROBI / KE"} /></span></div>
      </section>
      <div className={`reference-sheet route-body reference-subpage-body has-watermark reference-subpage-body-${pageKey.split("/")[0]}`}>
        <BrandWatermark position="top-right" className="page-watermark" />
        {isPublished && cmsPage.replaceDefaultSections ? <CmsPageBuilder sections={cmsPage.sections ?? []} /> : <>
          {paragraphs.length ? <div className="cms-page-body">{paragraphs.map((paragraph, index) => <p key={`${index}-${paragraph}`}><Md text={paragraph} /></p>)}</div> : children}
        </>}
      </div>
    </main>
    <SiteFooter />
    <ScrollScenes key={sceneKey} />
    <SitePolish />
  </div>;
}
