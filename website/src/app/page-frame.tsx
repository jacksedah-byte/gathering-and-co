"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "./site-chrome";
import ScrollScenes from "./scroll-scenes";
import { useCmsPage } from "./use-cms-page";
import CmsPageBuilder from "./cms-page-builder";
import { safeCmsHref } from "./cms-content";
import { useCmsMediaUrl } from "./cms-media";
import { BookCallLink } from "./contact-links";
import BrandWatermark from "./brand-watermark";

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

const visualAssets = [
  { src: "https://images.unsplash.com/photo-1638957835514-224c57ffe617?auto=format&fit=crop&w=1400&q=85", alt: "Illustrative photograph of an audience listening in a bright event hall" },
  { src: "https://images.unsplash.com/photo-1787767296743-b59cbed3809d?auto=format&fit=crop&w=1200&q=85", alt: "Illustrative photograph of people speaking together in a public place" },
  { src: "https://images.unsplash.com/photo-1627662166825-a860471632e4?auto=format&fit=crop&w=1200&q=85", alt: "Illustrative photograph of people sharing a meal and conversation" },
  { src: "https://images.unsplash.com/photo-1786772444593-63542e7d0618?auto=format&fit=crop&w=1200&q=85", alt: "Illustrative photograph of a neighbourhood conversation" },
];

const pageHeroImages: Record<string, string> = {
  "our-story": "https://images.unsplash.com/photo-1638957835514-224c57ffe617?auto=format&fit=crop&w=2000&q=85",
  "our-team": "https://images.unsplash.com/photo-1787767296743-b59cbed3809d?auto=format&fit=crop&w=2000&q=85",
  "what-we-do": "https://images.unsplash.com/photo-1638957835514-224c57ffe617?auto=format&fit=crop&w=2000&q=85",
  experiences: "https://images.unsplash.com/photo-1638957835514-224c57ffe617?auto=format&fit=crop&w=2000&q=85",
  platforms: "https://images.unsplash.com/photo-1627662166825-a860471632e4?auto=format&fit=crop&w=2000&q=85",
  insights: "https://images.unsplash.com/photo-1787767296743-b59cbed3809d?auto=format&fit=crop&w=2000&q=85",
  contact: "https://images.unsplash.com/photo-1786772444593-63542e7d0618?auto=format&fit=crop&w=2000&q=85",
};

function heroImageFor(pageKey: string) {
  const section = pageKey.split("/")[0];
  return pageHeroImages[section] ?? pageHeroImages[pageKey] ?? pageHeroImages["experiences"];
}

function assetIndexFor(pageKey: string) {
  return [...pageKey].reduce((total, character) => total + character.charCodeAt(0), 0) % visualAssets.length;
}

export default function PageFrame({ section, title, description, children, pageKey, heroImage, heroImageAlt, hideVisuals, notice, hideActions }: PageFrameProps) {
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
  const hasMedia = !hideVisuals && !["privacy-policy", "terms-and-conditions", "thank-you"].includes(pageKey);
  const realPhoto = Boolean(heroPhoto || heroImage);
  const assetIndex = assetIndexFor(pageKey);
  const primaryImage = visualAssets[assetIndex];
  const secondaryImage = visualAssets[(assetIndex + 1) % visualAssets.length];

  return <div className={`reference-site reference-subpage reference-subpage-${pageKey.split("/")[0]}`}>
    <SiteHeader />
    {notice}
    <main id="main-content" tabIndex={-1}>
      <section className="reference-hero reference-subpage-hero" aria-labelledby="page-title">
        <div className="reference-hero-photo" role="img" aria-label={realPhoto ? heroImageAlt || `Photograph for ${section}` : "Illustrative gathering photograph; not a company project image"} style={{ backgroundImage: `url("${heroPhoto || heroImage || heroImageFor(pageKey)}")` }} />
        <div className="reference-hero-shade" />
        <div className="reference-hero-copy" data-motion="rise">
          <p className="reference-kicker"><span className="live-dot" /> {publishedPage?.heroEyebrow || `${section} · The Gathering & Co.`}</p>
          <h1 id="page-title">{pageTitle}</h1>
          <p className="reference-lead">{pageDescription}</p>
                {!hideActions && <div className="reference-actions">
                  <Link className="reference-pill" href={primaryActionUrl}>{publishedPage?.primaryActionLabel || "Start a project"} <span aria-hidden="true">↗</span></Link>
                  <BookCallLink />
                  <Link className="reference-text-link" href={secondaryActionUrl}>{publishedPage?.secondaryActionLabel || "Ask us a question"} <span aria-hidden="true">↗</span></Link>
                </div>}
          <div className="reference-proof">{(heroProofPoints ?? ["Purpose before production", "People make the experience"]).map((point, index) => <span key={`${point}-${index}`}><b>{String(index + 1).padStart(2, "0")}</b> {point}</span>)}</div>
        </div>
        <div className="hero-caption hero-caption-one"><span className="caption-wave"><i/><i/><i/><i/></span><span>{publishedPage?.heroCaptionOne ?? "Every gathering begins with a reason."}</span></div>
        <div className="hero-caption hero-caption-two"><span className="caption-wave"><i/><i/><i/><i/></span><span>{publishedPage?.heroCaptionTwo ?? (realPhoto ? section : "Illustrative image · not project evidence")}</span></div>
        <div className="hero-curves" aria-hidden="true"><i/><i/><i/></div>
        <div className="hero-bottom-label"><span>{publishedPage?.heroBottomLeft ?? "GOOD THINGS HAPPEN WHEN PEOPLE COME TOGETHER"}</span><span>{publishedPage?.heroBottomRight ?? "NAIROBI / KE"}</span></div>
      </section>
      <div className={`reference-sheet route-body reference-subpage-body has-watermark reference-subpage-body-${pageKey.split("/")[0]}`}>
        <BrandWatermark position="top-right" className="page-watermark" />
        {isPublished && cmsPage.replaceDefaultSections ? <CmsPageBuilder sections={cmsPage.sections ?? []} /> : <>
          {paragraphs.length ? <div className="cms-page-body">{paragraphs.map((paragraph, index) => <p key={`${index}-${paragraph}`}>{paragraph}</p>)}</div> : children}
          {hasMedia && <section className="subpage-visuals" aria-label="Photo and video media placeholders">
          <div className="subpage-visuals-heading"><div><p className="reference-kicker">Visual story · {section}</p><h2>Show what this gathering <em>feels like.</em></h2></div><p>Illustrative media only. Replace with approved company photographs and video before publication.</p></div>
          <div className="subpage-media-grid">
            <figure className="subpage-photo subpage-photo-primary"><Image src={primaryImage.src} alt={primaryImage.alt} fill sizes="(max-width: 700px) 90vw, 55vw" /><figcaption>Illustrative image · replace with approved photography</figcaption></figure>
            <figure className="subpage-photo subpage-photo-secondary"><Image src={secondaryImage.src} alt={secondaryImage.alt} fill sizes="(max-width: 700px) 45vw, 35vw" /><figcaption>Illustrative image · not a company project</figcaption></figure>
            <div className="subpage-video" role="img" aria-label="Video placeholder for approved event footage"><span className="subpage-video-play" aria-hidden="true">▶</span><p className="reference-kicker">Video placeholder</p><p>Add approved event film or behind-the-scenes footage</p><small>NO VIDEO PROVIDED</small></div>
          </div>
          </section>}
        </>}
      </div>
    </main>
    <SiteFooter />
    <ScrollScenes key={sceneKey} />
  </div>;
}
