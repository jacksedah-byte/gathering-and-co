"use client";

import Link from "next/link";
import { useState } from "react";
import { useCmsDesign } from "./use-cms-design";
import { safeCmsHref } from "./cms-content";
import { useCmsMediaUrl } from "./cms-media";

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const design = useCmsDesign();
  const logoImageUrl = useCmsMediaUrl(design.logoImageUrl);
  const navigation = design.navigation.filter((item) => item.label.trim() && safeCmsHref(item.href));

  return <>
    <header className="site-header route-header">
      <Link className="wordmark" href="/" aria-label="The Gathering and Co. home"><span className={`wordmark-mark${logoImageUrl ? " wordmark-custom-image" : ""}`} aria-hidden="true" style={logoImageUrl ? { backgroundImage: `url("${logoImageUrl}")` } : undefined}>{!logoImageUrl && (design.logoMark ? <span className="wordmark-custom-mark">{design.logoMark}</span> : <><i /><i /><i /><i /></>)}</span><span>the gathering<span className="wordmark-amp">&</span>co.</span></Link>
      <nav className="desktop-nav" aria-label="Main navigation">{navigation.map(({ label, href }) => <Link key={`${label}-${href}`} href={safeCmsHref(href)}>{label}</Link>)}</nav>
      <Link className="header-cta" href={safeCmsHref(design.headerActionUrl) || "/start-a-project"}>{design.headerActionLabel} <span aria-hidden="true">↗</span></Link>
      <button className="menu-toggle route-menu-toggle" type="button" aria-expanded={menuOpen} aria-controls="public-menu" aria-label={menuOpen ? "Close navigation" : "Open navigation"} onClick={() => setMenuOpen(!menuOpen)}><span /><span /></button>
    </header>
    <nav className={`menu-panel ${menuOpen ? "menu-panel-open" : ""}`} id="public-menu" aria-label="Mobile navigation" aria-hidden={!menuOpen}>{navigation.map(({ label, href }, index) => <Link key={`${label}-${href}`} href={safeCmsHref(href)} onClick={() => setMenuOpen(false)}><span>0{index + 1}</span>{label}<b aria-hidden="true">↗</b></Link>)}</nav>
  </>;
}

export function SiteFooter() {
  const design = useCmsDesign();
  return <footer className="route-footer"><span>{design.footerCopyright}</span><span>{design.footerTagline}</span>{safeCmsHref(design.footerPrivacyUrl) && <Link href={safeCmsHref(design.footerPrivacyUrl)}>Privacy</Link>}{safeCmsHref(design.footerTermsUrl) && <Link href={safeCmsHref(design.footerTermsUrl)}>Terms</Link>}{design.showAdminFooterLink && <Link href="/admin">Admin preview</Link>}</footer>;
}
