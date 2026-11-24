import Link from "next/link";
import type { ReactNode } from "react";
import PrintButton from "./print-button";
import "./docs.css";
import { Md } from "./cms-render";

/**
 * A printable, always-current document built from CMS content. On screen it
 * shows as a page with a toolbar; "Save as PDF" prints it on A4.
 */
export default function DocShell({ kicker, title, lead, back = { href: "/", label: "Back to the website" }, footer, children }: {
  kicker: string;
  title: ReactNode;
  lead?: ReactNode;
  back?: { href: string; label: string };
  footer: string;
  children: ReactNode;
}) {
  return <div className="doc-page">
    <div className="doc-toolbar" role="toolbar" aria-label="Document actions">
      <Link className="doc-button" href={back.href}><Md text={back.label} /></Link>
      <span className="doc-toolbar-note">Always up to date. Choose “Save as PDF” in the print window.</span>
      <PrintButton />
    </div>
    <main className="doc-paper" id="main-content">
      <header className="doc-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="doc-mark" src="/brand/watermark-circle-on-dark.svg" alt="" aria-hidden="true" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="doc-logo" src="/brand/logo-horizontal-white-green.svg" alt="The Gathering & Co." />
        <p className="doc-kicker"><Md text={kicker} /></p>
        <h1>{title}</h1>
        {lead && <p className="doc-lead"><Md text={lead} /></p>}
      </header>
      <div className="doc-body">{children}</div>
      <footer className="doc-footer"><span><Md text={footer} /></span><span>thegatheringandco.online</span></footer>
    </main>
  </div>;
}

export function DocSection({ kicker, title, children }: { kicker?: string; title?: ReactNode; children: ReactNode }) {
  return <section className="doc-section">{kicker && <p className="doc-section-kicker"><Md text={kicker} /></p>}{title && <h2>{title}</h2>}{children}</section>;
}
