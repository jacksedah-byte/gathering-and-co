"use client";

import Link from "next/link";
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
      <span className="partner-mark-copy">
        <b>
          <Md text={partner.name} />
          {showTier && <em className="partner-mark-tier"><Md text={partner.tier} /></em>}
        </b>
        {/* The type is shown above when "show type" is on, so it isn't repeated here. */}
        {(() => {
          const line = partner.description && partner.description.trim().toLowerCase() !== partner.tier.trim().toLowerCase() ? partner.description : showTier ? "" : partner.tier;
          return line ? <small><Md text={line} /></small> : null;
        })()}
      </span>
      {href && (
        <span className="partner-mark-arrow row-button" aria-hidden="true">
          Visit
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

  const ordered = partners.filter((partner) => !CLIENT_TIERS.includes(partner.tier)).sort((a, b) => a.order - b.order);
  if (!settings.enabled || loading || ordered.length === 0) return null;

  const tiers = [...new Set(ordered.map((partner) => partner.tier))];

  return (
    <section
      className={`${variant === "home" ? "reference-sheet " : "partner-section-page "}partner-section${settings.grayscale ? " partner-section-mono" : ""}`}
      id={variant === "home" ? "partners" : "our-partners"}
      aria-labelledby="partners-title"
    >
      <div className="partner-section-head" data-motion="rise">
        <div>
          <p className="reference-kicker"><Md text={variant === "home" ? settings.eyebrow : settings.eyebrow.replace(/^\s*\d+\s*\/\s*/, "")} /></p>
          <h2 id="partners-title"><Md text={settings.heading} /></h2>
        </div>
        <div className="partner-section-intro">
          <p><Md text={settings.intro} /></p>
          <Link className="reference-text-link" href={ctaHref}>
            {ctaLabel}
          </Link>
        </div>
      </div>

      <div
        className={`partner-marquee partner-marquee-${settings.direction}${settings.pauseOnHover ? " partner-marquee-pause" : ""}`}
        style={
          {
            "--partner-duration": `${settings.speedSeconds}s`,
          } as React.CSSProperties
        }
      >
        <div className="partner-marquee-glow" aria-hidden="true" />
        <div className="partner-marquee-track">
          {[0, 1].map((copyIndex) => (
            <div
              className="partner-marquee-group"
              key={copyIndex}
              aria-hidden={copyIndex === 1 ? "true" : undefined}
            >
              {ordered.map((partner) => (
                <PartnerMark
                  key={`${copyIndex}-${partner.id}`}
                  partner={partner}
                  copyIndex={copyIndex}
                  showTier={settings.showTier}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="partner-section-foot">
        <span>
          {String(ordered.length).padStart(2, "0")} partner{ordered.length === 1 ? "" : "s"} &amp;
          collaborators
        </span>
        <span className="partner-tier-list">
          {tiers.map((tier) => (
            <i key={tier}><Md text={tier} /></i>
          ))}
        </span>
        <span>Good things happen together</span>
      </div>
    </section>
  );
}
