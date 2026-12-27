"use client";

import { AnimatedIcon, IconTrigger, socialIcon } from "./animated-icon";
import { ClosingCtaSection } from "./closing-cta-section";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useCmsDesign } from "./use-cms-design";
import { useCmsSiteSettings } from "./use-cms-site-settings";
import { isConvexConfigured } from "./cms-runtime-provider";
import { safeCmsHref, withinDates, type CmsNavigationItem } from "./cms-content";
import { FloatingContact, SitePopup } from "./site-extras";
import { useCmsMediaUrl } from "./cms-media";
import { DEFAULT_FOOTER_COLUMNS } from "../../convex/siteDefaults";
import { MobileActionBar } from "./contact-links";
import BrandWatermark from "./brand-watermark";
import { whatsappHref } from "./contact-hrefs";
import { Md } from "./cms-render";
import ThemeToggle from "./theme-toggle";
import { seasonalLogo } from "./seasons";
import { useSeason } from "./use-season";

const NEWSLETTER_CONSENT = "Occasional emails from The Gathering & Co. Unsubscribe at any time.";

function newTabProps(newTab?: boolean) {
  return newTab ? { target: "_blank", rel: "noopener noreferrer" } : {};
}

function DesktopNavItem({ item }: { item: CmsNavigationItem }) {
  const children = (item.children ?? []).filter((child) => child.label.trim() && safeCmsHref(child.href));
  const link = <Link className={item.highlight ? "nav-highlight" : undefined} href={safeCmsHref(item.href)} {...newTabProps(item.newTab)}><Md text={item.label} />{children.length > 0 && <span className="nav-caret" aria-hidden="true">▾</span>}</Link>;
  if (!children.length) return link;
  return <div className="nav-dropdown">
    {link}
    <div className="nav-dropdown-menu" role="group" aria-label={`${item.label} links`}>
      {children.map((child) => <Link key={`${child.label}-${child.href}`} href={safeCmsHref(child.href)} {...newTabProps(child.newTab)}><Md text={child.label} /></Link>)}
    </div>
  </div>;
}

export function SiteHeader() {
  const season = useSeason();
  const [menuOpen, setMenuOpen] = useState(false);
  const [announcementOpen, setAnnouncementOpen] = useState(true);
  const design = useCmsDesign();
  const settings = useCmsSiteSettings();
  const logoImageUrl = useCmsMediaUrl(design.logoImageUrl);
  const brandText = design.logoText?.trim() || "the gathering&co.";
  const navigation = design.navigation.filter((item) => item.label.trim() && safeCmsHref(item.href));
  const searchEnabled = settings.extras?.searchEnabled !== false;
  const announcementHref = safeCmsHref(settings.announcementHref);
  const showAnnouncement =
    settings.announcementEnabled && Boolean(settings.announcementText.trim()) && announcementOpen && withinDates(settings.extras?.announcementStart, settings.extras?.announcementEnd);

  return <>
    {showAnnouncement && (
      <div className="announcement-bar">
        <span className="announcement-dot" aria-hidden="true" />
        <p><Md text={settings.announcementText} /></p>
        {announcementHref && (
          <Link className="announcement-link" href={announcementHref}>
            <Md text={settings.announcementLabel || "Read more"} />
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
      <Link className="wordmark wordmark-official" href="/" aria-label={`${brandText} home`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={`wordmark-logo${!logoImageUrl && season?.logoAccent === "santa-hat" ? " wordmark-logo-holiday" : ""}`} src={logoImageUrl || seasonalLogo("/brand/logo-horizontal-white-green.svg", season)} alt="The Gathering & Co." width={156} height={61} />
      </Link>
      <nav className="desktop-nav" aria-label="Main navigation">{navigation.map((item) => <DesktopNavItem key={`${item.label}-${item.href}`} item={item} />)}{searchEnabled && <Link className="header-search-link" href="/search" aria-label="Search the website" title="Search"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m16.5 16.5 4 4" /></svg></Link>}</nav>
      <ThemeToggle />
      <Link className="header-cta" href={safeCmsHref(design.headerActionUrl) || "/start-a-project"}><Md text={design.headerActionLabel} /></Link>
      <button className="menu-toggle route-menu-toggle" type="button" aria-expanded={menuOpen} aria-controls="public-menu" aria-label={menuOpen ? "Close navigation" : "Open navigation"} onClick={() => setMenuOpen(!menuOpen)}><span /><span /></button>
    </header>
    <nav className={`menu-panel ${menuOpen ? "menu-panel-open" : ""}`} id="public-menu" aria-label="Mobile navigation" aria-hidden={!menuOpen}>{navigation.map((item, index) => <div className="menu-panel-group" key={`${item.label}-${item.href}`}><Link href={safeCmsHref(item.href)} {...newTabProps(item.newTab)} onClick={() => setMenuOpen(false)}><span>0{index + 1}</span><Md text={item.label} /></Link>{!!item.children?.length && <div className="menu-panel-sub">{item.children.filter((child) => child.label.trim() && safeCmsHref(child.href)).map((child) => <Link key={`${child.label}-${child.href}`} href={safeCmsHref(child.href)} {...newTabProps(child.newTab)} onClick={() => setMenuOpen(false)}><Md text={child.label} /></Link>)}</div>}</div>)}{searchEnabled && <div className="menu-panel-group"><Link href="/search" onClick={() => setMenuOpen(false)}><span>{String(navigation.length + 1).padStart(2, "0")}</span>Search</Link></div>}</nav>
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
        result.pending
          ? "Almost there. Check your inbox and open the link to confirm your email."
          : result.created
            ? settings.newsletterSuccess
            : "You’re already on the list. Thank you.",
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
        <h3><Md text={settings.newsletterHeading} /></h3>
        <p><Md text={settings.newsletterCopy} /></p>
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
          {status === "sending" ? "Joining…" : "Join the list"}
        </button>
      </div>
      <p className="footer-newsletter-consent"><Md text={NEWSLETTER_CONSENT} /> <Link href="/privacy-policy">Privacy notice</Link>.</p>
      {message && (
        <p className={`footer-newsletter-message${status === "error" ? " footer-newsletter-error" : ""}`} role="status">
          <Md text={message} />
        </p>
      )}
    </form>
  );
}

export function SiteFooter() {
  const season = useSeason();
  const design = useCmsDesign();
  const settings = useCmsSiteSettings();
  const logoImageUrl = useCmsMediaUrl(design.logoImageUrl);
  const brandText = design.logoText?.trim() || "the gathering&co.";
  const navigation = design.navigation.filter((item) => item.label.trim() && safeCmsHref(item.href));
  const socials = settings.socials.filter((social) => social.label && safeCmsHref(social.href));
  const contactAction = safeCmsHref(design.headerActionUrl) || "/start-a-project";
  const config = useQuery(api.site.publicConfig, isConvexConfigured ? {} : "skip");
  const columns = (config?.footerColumns ?? DEFAULT_FOOTER_COLUMNS).filter((column) => column.links.length);

  return <><ClosingCtaSection /><footer className="route-footer">
    <div className="footer-main">
      <div className="footer-brand">
        <Link className="footer-wordmark footer-wordmark-official" href="/" aria-label={`${brandText} home`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="footer-logo-official" src={logoImageUrl || seasonalLogo("/brand/logo-horizontal-white-green.svg", season)} alt="The Gathering & Co." width={300} height={118} loading="lazy" />
        </Link>
        <p className="footer-tagline"><Md text={design.footerTagline} /></p>
        <Link className="footer-cta" href={contactAction}>
          <Md text={design.headerActionLabel} />
        </Link>
      </div>
      <div className="footer-directory">
        {columns.length > 0 ? columns.map((column) => (
          <nav className="footer-column" aria-label={column.title} key={column.title}>
            <p className="footer-column-title"><Md text={column.title} /></p>
            <div className="footer-nav-links">
              {column.links.filter((link) => safeCmsHref(link.href)).map(({ label, href }) => (
                <Link key={`${label}-${href}`} href={safeCmsHref(href)}><Md text={label} /></Link>
              ))}
            </div>
          </nav>
        )) : navigation.length > 0 && (
          <nav className="footer-column" aria-label="Footer navigation">
            <p className="footer-column-title">Explore</p>
            <div className="footer-nav-links">
              {navigation.map(({ label, href }) => (
                <Link key={`${label}-${href}`} href={safeCmsHref(href)}><Md text={label} /></Link>
              ))}
            </div>
          </nav>
        )}
        <div className="footer-column footer-contact">
          <p className="footer-column-title">Connect</p>
          {settings.email && <IconTrigger name="mail" size={18}>{(p, icon) => <a {...p} className="footer-icon-link" href={`mailto:${settings.email}`}>{icon}<Md text={settings.email} /></a>}</IconTrigger>}
          {settings.partnershipsEmail && <IconTrigger name="mail" size={18}>{(p, icon) => <a {...p} className="footer-icon-link" href={`mailto:${settings.partnershipsEmail}`}>{icon}<Md text={settings.partnershipsEmail} /></a>}</IconTrigger>}
          {settings.phone && <IconTrigger name="phone" size={18}>{(p, icon) => <a {...p} className="footer-icon-link" href={`tel:${settings.phone.replace(/\s+/g, "")}`}>{icon}<Md text={settings.phone} /></a>}</IconTrigger>}
          {settings.whatsappNumber && whatsappHref(settings.whatsappNumber) && <IconTrigger name="messageCircle" size={18}>{(p, icon) => <a {...p} className="footer-icon-link" href={whatsappHref(settings.whatsappNumber)} target="_blank" rel="noopener noreferrer">{icon}WhatsApp us</a>}</IconTrigger>}
          {!settings.email && !settings.phone && <Link href="/contact">Send an enquiry</Link>}
          {socials.length > 0 && (
            <div className="footer-socials" aria-label="Social links">
              {socials.map((social) => (
                <IconTrigger key={`${social.label}-${social.href}`} name={socialIcon(social.label, social.href)} size={20} interaction="hover-loop">
                  {(p, icon) => (
                    <a
                      {...p}
                      className="footer-social-icon"
                      href={safeCmsHref(social.href)}
                      target={social.href.startsWith("https://") ? "_blank" : undefined}
                      rel={social.href.startsWith("https://") ? "noreferrer" : undefined}
                      aria-label={social.label}
                      title={social.label}
                    >
                      {icon}
                    </a>
                  )}
                </IconTrigger>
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
        {settings.location && <p className="footer-location footer-icon-link"><AnimatedIcon name="mapPin" size={18} interaction="hover-replay" /><Md text={settings.location} /></p>}
        {settings.hours && <p><Md text={settings.hours} /></p>}
      </div>
    </div>
    <div className="footer-bottom">
      <span><Md text={design.footerCopyright} /></span>
      <div className="footer-legal">
        {safeCmsHref(design.footerPrivacyUrl) && <Link href={safeCmsHref(design.footerPrivacyUrl)}>Privacy</Link>}
        {safeCmsHref(design.footerTermsUrl) && <Link href={safeCmsHref(design.footerTermsUrl)}>Terms</Link>}
        <Link href="/accessibility">Accessibility</Link>
        <Link href="/your-data">Your data</Link>
        <Link href="/complaints">Complaints</Link>
        {design.showAdminFooterLink && (
          <Link className="footer-cms-link" href="/admin">CMS</Link>
        )}
      </div>
    </div>
    <BrandWatermark tone="dark" position="bottom-left" className="footer-watermark" />
    <MobileActionBar />
  </footer><SitePopup /><FloatingContact /></>;
}
