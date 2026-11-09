"use client";

import Link from "next/link";
import { safeCmsHref } from "./cms-content";
import { useCmsMediaUrl } from "./cms-media";
import { useCmsPartners } from "./use-cms-partners";
import type { CmsPartner } from "./cms-content";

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
          {partner.name}
          {showTier && <em className="partner-mark-tier">{partner.tier}</em>}
        </b>
        <small>{partner.description || partner.tier}</small>
      </span>
      {href && (
        <span className="partner-mark-arrow" aria-hidden="true">
          ↗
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
      {content}
    </Link>
  ) : (
    <span className="partner-mark">{content}</span>
  );
}

export default function PartnersCarousel() {
  const { partners, settings, loading } = useCmsPartners();

  if (!settings.enabled || loading || partners.length === 0) return null;

  const ordered = [...partners].sort((a, b) => a.order - b.order);
  const tiers = [...new Set(ordered.map((partner) => partner.tier))];

  return (
    <section
      className={`reference-sheet partner-section${settings.grayscale ? " partner-section-mono" : ""}`}
      id="partners"
      aria-labelledby="partners-title"
    >
      <div className="partner-section-head" data-motion="rise">
        <div>
          <p className="reference-kicker">{settings.eyebrow}</p>
          <h2 id="partners-title">{settings.heading}</h2>
        </div>
        <div className="partner-section-intro">
          <p>{settings.intro}</p>
          <Link className="reference-text-link" href="/contact">
            Partner with us <span aria-hidden="true">↗</span>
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
            <i key={tier}>{tier}</i>
          ))}
        </span>
        <span>Managed in the CMS</span>
      </div>
    </section>
  );
}
