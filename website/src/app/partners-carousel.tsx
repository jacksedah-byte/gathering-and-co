"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { safeCmsHref } from "./cms-content";
import { useCmsMediaUrl } from "./cms-media";
import { useCmsPartners } from "./use-cms-partners";
import type { CmsPartner } from "./cms-content";
import { Md } from "./cms-render";

function initialsFor(name: string) {
  return name
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
}

function PartnerMark({
  partner,
  copyIndex,
  showTier,
}: {
  partner: CmsPartner;
  copyIndex: number;
  showTier: boolean;
}) {
  const logo = useCmsMediaUrl(partner.logo);
  const href = safeCmsHref(partner.url);
  // The type line (Event partner, Media partner…) is shown once, under the name.
  const typeLine = showTier ? partner.tier : partner.description && partner.description !== partner.tier ? partner.description : partner.tier;
  const content = (
    <>
      <span className={`partner-logo${logo ? " partner-logo-image" : ""}`}>
        {logo ? (
          <span
            className="partner-logo-art"
            role="img"
            aria-label={`${partner.name} logo`}
            style={{ backgroundImage: `url("${logo}")` }}
          />
        ) : (
          <span aria-hidden="true">{initialsFor(partner.name)}</span>
        )}
      </span>
      <span className="partner-mark-divider" aria-hidden="true" />
      <span className="partner-mark-copy">
        <b><Md text={partner.name} /></b>
        {typeLine && <em className="partner-mark-tier"><Md text={typeLine} /></em>}
      </span>
      {href && (
        <span className="partner-mark-arrow row-button" aria-hidden="true">
          Visit
          <svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 11 11 5M6 5h5v5" /></svg>
        </span>
      )}
    </>
  );

  return href ? (
    <Link
      className="partner-mark"
      href={href}
      tabIndex={copyIndex === 0 ? undefined : -1}
      target={href.startsWith("https://") ? "_blank" : undefined}
      rel={href.startsWith("https://") ? "noreferrer" : undefined}
    >
      <Md text={content} />
    </Link>
  ) : (
    <span className="partner-mark"><Md text={content} /></span>
  );
}

export const CLIENT_TIERS: string[] = ["Client", "Collaborator"];

/** Logos of clients and collaborators (Partners in the CMS, type Client or Collaborator). */
export function ClientsWall({ eyebrow = "Who we work with", heading = "Organisations we have worked with." }: { eyebrow?: string; heading?: string }) {
  const { partners, loading } = useCmsPartners();
  const clients = partners.filter((partner) => CLIENT_TIERS.includes(partner.tier)).sort((a, b) => a.order - b.order);
  if (loading || clients.length === 0) return null;
  return <section className="clients-wall" aria-labelledby="clients-title">
    <div className="clients-wall-head"><p className="reference-kicker"><Md text={eyebrow} /></p><h2 id="clients-title"><Md text={heading} /></h2></div>
    <div className="clients-wall-grid">{clients.map((client) => <PartnerMark key={client.id} partner={client} copyIndex={0} showTier={false} />)}</div>
  </section>;
}

/**
 * Partners and collaborators in a moving row. On the homepage it is a numbered section; on other
 * pages (variant "page") it drops the section number and the button points to the page's own form.
 */
export default function PartnersCarousel({ variant = "home", ctaHref = "/contact", ctaLabel = "Partner with us" }: { variant?: "home" | "page"; ctaHref?: string; ctaLabel?: string } = {}) {
  const { partners, settings, loading } = useCmsPartners();
  const ref = useRef<HTMLElement>(null);
  // Animations start when the section scrolls into view.
  useEffect(() => {
    const el = ref.current;
    if (!el || el.dataset.in) return;
    if (typeof IntersectionObserver === "undefined") { el.dataset.in = "1"; return; }
    const io = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { el.dataset.in = "1"; io.disconnect(); } }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  });

  const ordered = partners.filter((partner) => !CLIENT_TIERS.includes(partner.tier)).sort((a, b) => a.order - b.order);
  if (!settings.enabled || loading || ordered.length === 0) return null;

  return (
    <section
      ref={ref}
      className={`${variant === "home" ? "reference-sheet " : "partner-section-page "}partner-section partner-room${settings.grayscale ? " partner-section-mono" : ""}`}
      id={variant === "home" ? "partners" : "our-partners"}
      aria-labelledby={`partners-title-${variant}`}
    >
      <svg className="partner-room-swoosh" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id={`pr-g-${variant}`} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#33CC7A" stopOpacity="0" /><stop offset=".5" stopColor="#33CC7A" stopOpacity=".65" /><stop offset="1" stopColor="#5FD99A" /></linearGradient></defs>
        <path fill={`url(#pr-g-${variant})`} d="M120 0 C 230 30 330 110 400 250 L 400 0 Z">
          <animate attributeName="d" dur="10s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" values="M120 0 C 230 30 330 110 400 250 L 400 0 Z;M150 0 C 250 40 340 130 400 270 L 400 0 Z;M120 0 C 230 30 330 110 400 250 L 400 0 Z" />
        </path>
      </svg>
      <span className="partner-room-wash" aria-hidden="true" />

      <div className="partner-section-head">
        <div className="partner-room-title">
          <p className="reference-kicker partner-room-kicker"><Md text={settings.eyebrow.replace(/^\s*\d+\s*\/\s*/, "")} /><span aria-hidden="true" /></p>
          <h2 id={`partners-title-${variant}`}>
            <Md text={settings.heading} />
            <svg className="partner-room-underline" viewBox="0 0 420 24" preserveAspectRatio="none" aria-hidden="true"><path d="M6 18 C 120 4 300 2 414 12" /></svg>
          </h2>
        </div>
        <div className="partner-section-intro">
          <p><Md text={settings.intro} /></p>
          <Link className="partner-room-button" href={ctaHref}>
            {ctaLabel}
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </Link>
        </div>
      </div>

      <div
        className={`partner-marquee partner-marquee-${settings.direction}${settings.pauseOnHover ? " partner-marquee-pause" : ""}`}
        style={{ "--partner-duration": `${settings.speedSeconds}s` } as React.CSSProperties}
      >
        <div className="partner-marquee-track">
          {[0, 1].map((copyIndex) => (
            <div className="partner-marquee-group" key={copyIndex} aria-hidden={copyIndex === 1 ? "true" : undefined}>
              {ordered.map((partner, i) => (
                <div className="partner-room-item" key={`${copyIndex}-${partner.id}`} style={{ ["--i" as string]: String(i) }}>
                  <PartnerMark partner={partner} copyIndex={copyIndex} showTier={settings.showTier} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="partner-section-foot">
        <span>Our partners &amp; collaborators</span>
        <span className="partner-room-tagline">Good things happen together<i aria-hidden="true" /></span>
      </div>
    </section>
  );
}
