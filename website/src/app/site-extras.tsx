"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { safeCmsHref, withinDates } from "./cms-content";
import { useCmsMediaUrl } from "./cms-media";
import { Md } from "./cms-render";
import { useCmsSiteSettings } from "./use-cms-site-settings";
import { whatsappHref } from "./contact-hrefs";

const POPUP_KEY = "tgc-popup-dismissed";

function pathMatches(pages: string | undefined, path: string) {
  const list = (pages ?? "all").split(/[\n,]/).map((p) => p.trim()).filter(Boolean);
  if (!list.length || list.some((p) => p.toLowerCase() === "all")) return true;
  return list.some((p) => (p.endsWith("*") ? path.startsWith(p.slice(0, -1)) : path === p || path === `${p}/`));
}

function readDismissed(): { at: number; sig: string } | null {
  try {
    const raw = window.localStorage.getItem(POPUP_KEY);
    return raw ? (JSON.parse(raw) as { at: number; sig: string }) : null;
  } catch {
    return null;
  }
}

/** The CMS pop-up: shown after a delay on chosen pages, then not again for the chosen number of days. */
export function SitePopup() {
  const { extras } = useCmsSiteSettings();
  const path = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const image = useCmsMediaUrl(extras?.popupImage);
  const signature = `${extras?.popupTitle ?? ""}|${extras?.popupBody ?? ""}`;
  const eligible = !!extras?.popupEnabled && !!(extras.popupTitle || extras.popupBody) && withinDates(extras.popupStart, extras.popupEnd) && pathMatches(extras.popupPages, path);

  useEffect(() => {
    if (!eligible) return;
    const dismissed = readDismissed();
    const days = extras?.popupFrequencyDays ?? 7;
    if (dismissed && dismissed.sig === signature && days > 0 && Date.now() - dismissed.at < days * 86_400_000) return;
    const timer = window.setTimeout(() => setOpen(true), Math.max(0, extras?.popupDelaySeconds ?? 6) * 1000);
    return () => window.clearTimeout(timer);
  }, [eligible, signature, extras?.popupDelaySeconds, extras?.popupFrequencyDays]);

  useEffect(() => {
    if (!open) return;
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function close() {
    setOpen(false);
    try {
      window.localStorage.setItem(POPUP_KEY, JSON.stringify({ at: Date.now(), sig: signature }));
    } catch {
      // Private browsing: it simply shows again next visit.
    }
  }

  if (!open || !extras) return null;
  const href = safeCmsHref(extras.popupButtonHref ?? "");
  return (
    <div className="site-popup-backdrop" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="site-popup" role="dialog" aria-modal="true" aria-labelledby="site-popup-title" tabIndex={-1} ref={dialogRef}>
        <button type="button" className="site-popup-close" aria-label="Close" onClick={close}>×</button>
        {image && <div className="site-popup-image" role="img" aria-label="" style={{ backgroundImage: `url("${image}")` }} />}
        <div className="site-popup-copy">
          {extras.popupTitle && <h2 id="site-popup-title"><Md text={extras.popupTitle} /></h2>}
          {(extras.popupBody ?? "").split(/\n\s*\n/).filter(Boolean).map((p, i) => <p key={i}><Md text={p} /></p>)}
          {href && extras.popupButtonLabel && <Link className="reference-pill" href={href} onClick={close}><Md text={extras.popupButtonLabel} /></Link>}
        </div>
      </div>
    </div>
  );
}

/** A small WhatsApp and/or "Book a call" button in the corner of every public page. */
export function FloatingContact() {
  const settings = useCmsSiteSettings();
  const mode = settings.extras?.floatingContact ?? "off";
  if (mode === "off") return null;
  const wa = settings.whatsappNumber ? whatsappHref(settings.whatsappNumber, "Hello The Gathering & Co., I'd like to talk about an event.") : "";
  const booking = settings.bookingUrl?.startsWith("https://") ? settings.bookingUrl : "";
  const showWa = (mode === "whatsapp" || mode === "both") && wa;
  const showBook = (mode === "booking" || mode === "both") && booking;
  if (!showWa && !showBook) return null;
  return (
    <div className="floating-contact">
      {showBook && <a className="floating-contact-book" href={booking} target="_blank" rel="noopener noreferrer">Book a call</a>}
      {showWa && (
        <a className="floating-contact-wa" href={wa} target="_blank" rel="noopener noreferrer" aria-label="Message us on WhatsApp">
          <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.6-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.6-.3Z"/></svg>
        </a>
      )}
    </div>
  );
}
