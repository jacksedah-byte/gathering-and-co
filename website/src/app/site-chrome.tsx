"use client";

import Link from "next/link";
import { useState } from "react";

const navigation = [
  ["Home", "/"],
  ["What We Do", "/what-we-do"],
  ["Experiences & Work", "/experiences"],
  ["Our Platforms", "/platforms"],
  ["Our Story", "/our-story"],
  ["Our Team", "/our-team"],
  ["Insights", "/insights"],
  ["Contact", "/contact"],
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return <>
    <header className="site-header route-header">
      <Link className="wordmark" href="/" aria-label="The Gathering and Co. home"><span className="wordmark-mark" aria-hidden="true"><i /><i /><i /><i /></span><span>the gathering<span className="wordmark-amp">&</span>co.</span></Link>
      <nav className="desktop-nav" aria-label="Main navigation">{navigation.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}</nav>
      <Link className="header-cta" href="/start-a-project">Start a conversation <span aria-hidden="true">↗</span></Link>
      <button className="menu-toggle route-menu-toggle" type="button" aria-expanded={menuOpen} aria-controls="public-menu" aria-label={menuOpen ? "Close navigation" : "Open navigation"} onClick={() => setMenuOpen(!menuOpen)}><span /><span /></button>
    </header>
    <nav className={`menu-panel ${menuOpen ? "menu-panel-open" : ""}`} id="public-menu" aria-label="Mobile navigation" aria-hidden={!menuOpen}>{navigation.map(([label, href], index) => <Link key={href} href={href} onClick={() => setMenuOpen(false)}><span>0{index + 1}</span>{label}<b aria-hidden="true">↗</b></Link>)}</nav>
  </>;
}

export function SiteFooter() {
  return <footer className="route-footer"><span>© 2026 The Gathering & Co.</span><span>Good things happen when people come together.</span><Link href="/privacy-policy">Privacy</Link><Link href="/terms-and-conditions">Terms</Link><Link href="/admin">Admin preview</Link></footer>;
}
