"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ctaForPath, ctaList, type CtaIcon } from "./closing-cta";
import { safeCmsHref } from "./cms-content";
import { safeBookingUrl } from "./contact-hrefs";
import { useCmsMediaUrl } from "./cms-media";
import { Md } from "./cms-render";
import { useCmsSiteSettings } from "./use-cms-site-settings";

const ICON_PATHS: Record<CtaIcon, React.ReactNode> = {
  calendar: <><rect x="4" y="6" width="24" height="22" rx="3" /><path d="M4 13h24M11 3v6M21 3v6" /><path d="m11.5 20 3.2 3.2 6-6.4" /></>,
  layers: <><path d="m16 4 12 6.5L16 17 4 10.5 16 4Z" /><path d="m4 16 12 6.5L28 16" /><path d="m4 21.5 12 6.5 12-6.5" /></>,
  megaphone: <><path d="M5 13v6a2 2 0 0 0 2 2h3l9 6V6l-9 6H7a2 2 0 0 0-2 1Z" /><path d="M10 21v5a2 2 0 0 0 4 0v-3" /><path d="M23 12.5a5 5 0 0 1 0 7" /><path d="M26 9.5a9 9 0 0 1 0 13" /></>,
  people: <><circle cx="16" cy="10" r="4.5" /><path d="M8 27v-2.5a8 8 0 0 1 16 0V27" /><circle cx="6.5" cy="13" r="3" /><path d="M2 25v-1.5A5 5 0 0 1 6.5 18.6" /><circle cx="25.5" cy="13" r="3" /><path d="M30 25v-1.5a5 5 0 0 0-4.5-4.9" /></>,
  handshake: <><path d="m3 12 5-5 6 2 4-2 4 2 7 5" /><path d="M3 12v6l9 8a2 2 0 0 0 3-2.6" /><path d="M29 12v6l-7 6" /><path d="m11 14 4-3 4 1 6 6" /><path d="m15 22 3 3M18 20l3 3" /></>,
  spark: <><path d="M16 3v6M16 23v6M3 16h6M23 16h6" /><path d="m7 7 4 4M21 21l4 4M25 7l-4 4M11 21l-4 4" /><circle cx="16" cy="16" r="3.5" /></>,
  globe: <><circle cx="16" cy="16" r="12" /><path d="M4 16h24M16 4c3.5 3.4 5 7.4 5 12s-1.5 8.6-5 12c-3.5-3.4-5-7.4-5-12s1.5-8.6 5-12Z" /></>,
  ticket: <><path d="M4 10a2 2 0 0 0 2-2h20a2 2 0 0 0 2 2v3a3 3 0 0 0 0 6v3a2 2 0 0 0-2 2H6a2 2 0 0 0-2-2v-3a3 3 0 0 0 0-6v-3Z" /><path d="M13 8v16" strokeDasharray="2 3" /></>,
  mic: <><rect x="11" y="3" width="10" height="16" rx="5" /><path d="M6 15a10 10 0 0 0 20 0M16 25v4M11 29h10" /></>,
  chart: <><path d="M4 28h24" /><path d="M8 24v-7M14 24V11M20 24v-9M26 24V6" /><path d="m7 13 6-5 6 4 7-7" /></>,
};

function CtaIconSvg({ name }: { name: CtaIcon }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {ICON_PATHS[name] ?? ICON_PATHS.spark}
    </svg>
  );
}

/** The call to action above the footer, chosen per page in Settings › Closing calls to action. */
export function ClosingCtaSection() {
  const path = usePathname() || "/";
  const settings = useCmsSiteSettings();
  const cta = ctaForPath(ctaList(settings.extras), path);
  const imageUrl = useCmsMediaUrl(cta?.image);
  const ref = useRef<HTMLElement>(null);
  // Animations start when the section scrolls into view.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") { el.dataset.in = "1"; return; }
    const io = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { el.dataset.in = "1"; io.disconnect(); } }, { threshold: 0.18 });
    io.observe(el);
    return () => io.disconnect();
  }, [cta?.id]);

  if (!cta) return null;
  const primary = safeCmsHref(cta.primaryHref) || "/start-a-project";
  const booking = safeBookingUrl(settings.bookingUrl);
  const secondary = safeCmsHref(cta.secondaryHref) || booking || "";
  const secondaryExternal = /^https?:/.test(secondary);
  const cards = cta.cards.filter((c) => c.label).slice(0, 4);

  return (
    <section ref={ref} className={`closing-cta${imageUrl ? " has-photo" : ""}`} id="start" aria-labelledby={`cta-${cta.id}-title`}>
      <svg className="closing-cta-swoosh closing-cta-swoosh-deep" viewBox="0 0 900 300" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id={`cta-p-${cta.id}`} x1="0" x2="1"><stop offset="0" stopColor="#33CC7A" stopOpacity=".38" /><stop offset=".55" stopColor="#1F3954" stopOpacity=".55" /><stop offset="1" stopColor="#1F3954" stopOpacity="0" /></linearGradient></defs>
        <path fill={`url(#cta-p-${cta.id})`} d="M0 40 C 220 190 520 270 900 300 L 0 300 Z">
          <animate attributeName="d" dur="11s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" values="M0 40 C 220 190 520 270 900 300 L 0 300 Z;M0 70 C 260 200 540 260 900 296 L 0 300 Z;M0 40 C 220 190 520 270 900 300 L 0 300 Z" />
        </path>
      </svg>
      <svg className="closing-cta-swoosh closing-cta-swoosh-green" viewBox="0 0 1200 320" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id={`cta-g-${cta.id}`} x1="0" x2="1"><stop offset="0" stopColor="#33CC7A" stopOpacity="0" /><stop offset=".35" stopColor="#33CC7A" /><stop offset="1" stopColor="#5FD99A" /></linearGradient></defs>
        <path className="closing-cta-swoosh-line" fill="none" stroke={`url(#cta-g-${cta.id})`} strokeWidth="26" strokeLinecap="round" d="M80 320 C 360 150 760 190 1200 40">
          <animate attributeName="d" dur="9s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" values="M80 320 C 360 150 760 190 1200 40;M60 320 C 380 170 780 170 1200 60;M80 320 C 360 150 760 190 1200 40" />
        </path>
      </svg>

      {imageUrl && (
        <div className="closing-cta-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageUrl} alt={cta.imageAlt || ""} loading="lazy" decoding="async" />
          <span className="closing-cta-glow" aria-hidden="true" />
          <span className="closing-cta-shade" aria-hidden="true" />
        </div>
      )}

      <div className="closing-cta-inner">
        <div className="closing-cta-copy">
          {cta.kicker && <p className="closing-cta-kicker"><Md text={cta.kicker} /><span aria-hidden="true" /></p>}
          <h2 id={`cta-${cta.id}-title`}>
            {cta.headline && <span className="closing-cta-line"><Md text={cta.headline} /></span>}
            {cta.highlight && (
              <span className="closing-cta-line closing-cta-highlight">
                <Md text={cta.highlight} />
                <svg viewBox="0 0 640 28" preserveAspectRatio="none" aria-hidden="true"><path d="M6 22 C 180 6 420 2 634 14" /></svg>
              </span>
            )}
          </h2>
          {cta.body && <p className="closing-cta-body"><Md text={cta.body} /></p>}
          <div className="closing-cta-actions">
            {cta.primaryLabel && (
              <Link className="closing-cta-primary" href={primary}>
                <span><Md text={cta.primaryLabel} /></span>
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </Link>
            )}
            {cta.secondaryLabel && secondary && (
              <a className="closing-cta-secondary" href={secondary} {...(secondaryExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{ICON_PATHS.calendar}</svg>
                <span><Md text={cta.secondaryLabel} /></span>
                {secondaryExternal && <span className="sr-only"> (opens in a new tab)</span>}
              </a>
            )}
          </div>
        </div>

        {cards.length > 0 && (
          <ul className="closing-cta-cards" style={{ ["--cols" as string]: String(cards.length) }}>
            {cards.map((c, i) => {
              const inner = <>
                <span className={`closing-cta-icon ${i % 2 ? "is-green" : "is-sand"}`}><CtaIconSvg name={c.icon as CtaIcon} /></span>
                <span className="closing-cta-card-label"><Md text={c.label} /></span>
                <svg className="closing-cta-card-line" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><path d="M3 7 C 30 2 70 2 97 6" /></svg>
              </>;
              const href = c.href ? safeCmsHref(c.href) : "";
              return (
                <li key={`${c.label}-${i}`} style={{ ["--i" as string]: String(i) }}>
                  {href ? <Link href={href}>{inner}</Link> : <div>{inner}</div>}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
