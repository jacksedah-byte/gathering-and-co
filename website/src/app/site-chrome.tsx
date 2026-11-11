"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useCmsDesign } from "./use-cms-design";
import { useCmsSiteSettings } from "./use-cms-site-settings";
import { isConvexConfigured } from "./cms-runtime-provider";
import { safeCmsHref } from "./cms-content";
import { useCmsMediaUrl } from "./cms-media";
import { DEFAULT_FOOTER_COLUMNS } from "../../convex/siteDefaults";
import { WhatsAppButton } from "./contact-links";
import { whatsappHref } from "./contact-hrefs";

const NEWSLETTER_CONSENT = "Occasional emails from The Gathering & Co. Unsubscribe at any time.";

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [announcementOpen, setAnnouncementOpen] = useState(true);
  const design = useCmsDesign();
  const settings = useCmsSiteSettings();
  const logoImageUrl = useCmsMediaUrl(design.logoImageUrl);
  const brandText = design.logoText?.trim() || "the gathering&co.";
  const ampersand = brandText.indexOf("&");
  const navigation = design.navigation.filter((item) => item.label.trim() && safeCmsHref(item.href));
  const announcementHref = safeCmsHref(settings.announcementHref);
  const showAnnouncement =
    settings.announcementEnabled && Boolean(settings.announcementText.trim()) && announcementOpen;

  return <>
    {showAnnouncement && (
      <div className="announcement-bar">
        <span className="announcement-dot" aria-hidden="true" />
        <p>{settings.announcementText}</p>
        {announcementHref && (
          <Link className="announcement-link" href={announcementHref}>
            {settings.announcementLabel || "Read more"} <span aria-hidden="true">↗</span>
          </Link>
        )}
        <button
          type="button"
          className="announcement-close"
          aria-label="Dismiss announcement"
          onClick={() => setAnnouncementOpen(false)}
        >
          ×
        </button>
      </div>
    )}
    <header className="site-header route-header">
      <Link className="wordmark" href="/" aria-label={`${brandText} home`}><span className={`wordmark-mark${logoImageUrl ? " wordmark-custom-image" : ""}`} aria-hidden="true" style={logoImageUrl ? { backgroundImage: `url("${logoImageUrl}")` } : undefined}>{!logoImageUrl && (design.logoMark ? <span className="wordmark-custom-mark">{design.logoMark}</span> : <><i /><i /><i /><i /></>)}</span><span>{ampersand === -1 ? brandText : <>{brandText.slice(0, ampersand)}<span className="wordmark-amp">&</span>{brandText.slice(ampersand + 1)}</>}</span></Link>
      <nav className="desktop-nav" aria-label="Main navigation">{navigation.map(({ label, href }) => <Link key={`${label}-${href}`} href={safeCmsHref(href)}>{label}</Link>)}</nav>
      <Link className="header-cta" href={safeCmsHref(design.headerActionUrl) || "/start-a-project"}>{design.headerActionLabel} <span aria-hidden="true">↗</span></Link>
      <button className="menu-toggle route-menu-toggle" type="button" aria-expanded={menuOpen} aria-controls="public-menu" aria-label={menuOpen ? "Close navigation" : "Open navigation"} onClick={() => setMenuOpen(!menuOpen)}><span /><span /></button>
    </header>
    <nav className={`menu-panel ${menuOpen ? "menu-panel-open" : ""}`} id="public-menu" aria-label="Mobile navigation" aria-hidden={!menuOpen}>{navigation.map(({ label, href }, index) => <Link key={`${label}-${href}`} href={safeCmsHref(href)} onClick={() => setMenuOpen(false)}><span>0{index + 1}</span>{label}<b aria-hidden="true">↗</b></Link>)}</nav>
  </>;
}

function FooterNewsletter() {
  const settings = useCmsSiteSettings();
  const createSubscriber = useMutation(api.cms.createSubscriber);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  if (!settings.newsletterEnabled) return null;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isConvexConfigured) {
      setStatus("error");
      setMessage("The newsletter opens once the CMS backend is connected.");
      return;
    }
    setStatus("sending");
    setMessage("");
    try {
      const result = await createSubscriber({ email, source: "Footer", consentText: NEWSLETTER_CONSENT });
      setStatus("done");
      setMessage(
        result.created
          ? settings.newsletterSuccess
          : "You’re already on the list — thank you.",
      );
      setEmail("");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Please try again.");
    }
  };

  return (
    <form className="footer-newsletter" id="newsletter" onSubmit={submit}>
      <div>
        <p className="footer-newsletter-kicker">STAY IN THE ROOM</p>
        <h3>{settings.newsletterHeading}</h3>
        <p>{settings.newsletterCopy}</p>
      </div>
      <div className="footer-newsletter-form">
        <label className="sr-only" htmlFor="footer-newsletter-email">
          Email address
        </label>
        <input
          id="footer-newsletter-email"
          type="email"
          required
          value={email}
          placeholder="you@example.com"
          autoComplete="email"
          onChange={(event) => setEmail(event.target.value)}
        />
        <button type="submit" disabled={status === "sending"}>
          {status === "sending" ? "Joining…" : "Join the list"} <span aria-hidden="true">↗</span>
        </button>
      </div>
      <p className="footer-newsletter-consent">{NEWSLETTER_CONSENT} <Link href="/privacy-policy">Privacy notice</Link>.</p>
      {message && (
        <p className={`footer-newsletter-message${status === "error" ? " footer-newsletter-error" : ""}`} role="status">
          {message}
        </p>
      )}
    </form>
  );
}

export function SiteFooter() {
  const design = useCmsDesign();
  const settings = useCmsSiteSettings();
  const logoImageUrl = useCmsMediaUrl(design.logoImageUrl);
  const brandText = design.logoText?.trim() || "the gathering&co.";
  const ampersand = brandText.indexOf("&");
  const navigation = design.navigation.filter((item) => item.label.trim() && safeCmsHref(item.href));
  const socials = settings.socials.filter((social) => social.label && safeCmsHref(social.href));
  const contactAction = safeCmsHref(design.headerActionUrl) || "/start-a-project";
  const config = useQuery(api.site.publicConfig, isConvexConfigured ? {} : "skip");
  const columns = (config?.footerColumns ?? DEFAULT_FOOTER_COLUMNS).filter((column) => column.links.length);

  return <footer className="route-footer">
    <div className="footer-main">
      <div className="footer-brand">
        <Link className="footer-wordmark" href="/" aria-label={`${brandText} home`}>
          {logoImageUrl && (
            <span
              className="footer-logo"
              style={{ backgroundImage: `url("${logoImageUrl}")` }}
              aria-hidden="true"
            />
          )}
          <span>
            {ampersand === -1 ? brandText : <>{brandText.slice(0, ampersand)}<span className="footer-amp">&</span>{brandText.slice(ampersand + 1)}</>}
          </span>
        </Link>
        <p className="footer-tagline">{design.footerTagline}</p>
        <Link className="footer-cta" href={contactAction}>
          {design.headerActionLabel} <span aria-hidden="true">↗</span>
        </Link>
      </div>
      <div className="footer-directory">
        {columns.length > 0 ? columns.map((column) => (
          <nav className="footer-column" aria-label={column.title} key={column.title}>
            <p className="footer-column-title">{column.title}</p>
            <div className="footer-nav-links">
              {column.links.filter((link) => safeCmsHref(link.href)).map(({ label, href }) => (
                <Link key={`${label}-${href}`} href={safeCmsHref(href)}>{label}</Link>
              ))}
            </div>
          </nav>
        )) : navigation.length > 0 && (
          <nav className="footer-column" aria-label="Footer navigation">
            <p className="footer-column-title">Explore</p>
            <div className="footer-nav-links">
              {navigation.map(({ label, href }) => (
                <Link key={`${label}-${href}`} href={safeCmsHref(href)}>{label}</Link>
              ))}
            </div>
          </nav>
        )}
        <div className="footer-column footer-contact">
          <p className="footer-column-title">Connect</p>
          {settings.email && <a href={`mailto:${settings.email}`}>{settings.email}</a>}
          {settings.partnershipsEmail && <a href={`mailto:${settings.partnershipsEmail}`}>{settings.partnershipsEmail}</a>}
          {settings.phone && <a href={`tel:${settings.phone.replace(/\s+/g, "")}`}>{settings.phone}</a>}
          {settings.whatsappNumber && whatsappHref(settings.whatsappNumber) && <a href={whatsappHref(settings.whatsappNumber)} target="_blank" rel="noopener noreferrer">WhatsApp us</a>}
          {!settings.email && !settings.phone && <Link href="/contact">Send an enquiry</Link>}
          {socials.length > 0 && (
            <div className="footer-socials" aria-label="Social links">
              {socials.map((social) => (
                <a
                  key={`${social.label}-${social.href}`}
                  href={safeCmsHref(social.href)}
                  target={social.href.startsWith("https://") ? "_blank" : undefined}
                  rel={social.href.startsWith("https://") ? "noreferrer" : undefined}
                >
                  {social.label}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
    <div className="footer-extras">
      <FooterNewsletter />
      <div className="footer-visit">
        <p className="footer-column-title">Visit</p>
        {settings.location && <p className="footer-location">{settings.location}</p>}
        {settings.hours && <p>{settings.hours}</p>}
      </div>
    </div>
    <div className="footer-bottom">
      <span>{design.footerCopyright}</span>
      <div className="footer-legal">
        {safeCmsHref(design.footerPrivacyUrl) && <Link href={safeCmsHref(design.footerPrivacyUrl)}>Privacy</Link>}
        {safeCmsHref(design.footerTermsUrl) && <Link href={safeCmsHref(design.footerTermsUrl)}>Terms</Link>}
        <Link href="/accessibility">Accessibility</Link>
        {design.showAdminFooterLink && (
          <Link className="footer-cms-link" href="/admin">CMS <span aria-hidden="true">↗</span></Link>
        )}
      </div>
    </div>
    <WhatsAppButton />
  </footer>;
}
