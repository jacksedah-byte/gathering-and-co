"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCmsSiteSettings } from "./use-cms-site-settings";
import { safeBookingUrl, whatsappHref } from "./contact-hrefs";
import { AnimatedIcon } from "./animated-icons";

/** "Book a call", shown next to "Start a project" only when a booking page is set in Settings. */
export function BookCallLink({ className = "reference-text-link" }: { className?: string }) {
  const settings = useCmsSiteSettings();
  const href = safeBookingUrl(settings.bookingUrl);
  if (!href) return null;
  return <a className={`${className} icon-trigger`} href={href} target="_blank" rel="noopener noreferrer"><AnimatedIcon name="calendar" /><span className="icon-label">Book a call</span><span className="sr-only"> (opens our calendar in a new tab)</span></a>;
}

/** Floating WhatsApp chat button, shown on every page only when a WhatsApp number is set. */
export function WhatsAppButton() {
  const settings = useCmsSiteSettings();
  const href = settings.whatsappNumber ? whatsappHref(settings.whatsappNumber, "Hello The Gathering & Co., I'd like to talk about an event.") : "";
  if (!href) return null;
  return <a className="whatsapp-float" href={href} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp (opens in a new tab)">
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path fill="currentColor" d="M16.02 3C8.85 3 3.03 8.8 3.03 15.95c0 2.29.6 4.52 1.74 6.49L3 29l6.73-1.76a13 13 0 0 0 6.29 1.6h.01c7.16 0 12.98-5.8 12.98-12.95C29 8.8 23.18 3 16.02 3Zm0 23.66h-.01a10.8 10.8 0 0 1-5.5-1.5l-.4-.23-3.99 1.04 1.07-3.88-.26-.4a10.7 10.7 0 0 1-1.66-5.74c0-5.94 4.84-10.77 10.8-10.77 5.94 0 10.77 4.83 10.77 10.78 0 5.94-4.84 10.7-10.82 10.7Zm5.92-8.03c-.32-.16-1.92-.95-2.22-1.05-.3-.11-.51-.16-.73.16-.21.32-.84 1.05-1.02 1.26-.19.22-.38.24-.7.08-.32-.16-1.37-.5-2.6-1.6a9.8 9.8 0 0 1-1.8-2.23c-.19-.32-.02-.5.14-.66.15-.14.32-.38.49-.57.16-.19.21-.32.32-.54.1-.21.05-.4-.03-.56-.08-.16-.72-1.74-.99-2.38-.26-.62-.53-.54-.73-.55h-.62c-.21 0-.56.08-.86.4-.29.32-1.12 1.1-1.12 2.67 0 1.58 1.15 3.1 1.31 3.32.16.21 2.26 3.45 5.48 4.84.77.33 1.37.53 1.83.68.77.24 1.47.21 2.03.13.62-.09 1.92-.78 2.19-1.54.27-.76.27-1.41.19-1.54-.08-.14-.3-.22-.62-.38Z"/></svg>
    <span>WhatsApp</span>
  </a>;
}

/**
 * Phones only: a bar fixed to the bottom of the screen with "Start a project",
 * plus Call and WhatsApp when those are set in Settings. Hidden on the contact pages themselves.
 */
export function MobileActionBar() {
  const settings = useCmsSiteSettings();
  const pathname = usePathname() ?? "";
  if (/^\/(start-a-project|contact|thank-you)(\/|$)/.test(pathname)) return null;
  const wa = settings.whatsappNumber ? whatsappHref(settings.whatsappNumber, "Hello The Gathering & Co., I'd like to talk about an event.") : "";
  const tel = settings.phone ? `tel:${settings.phone.replace(/\s+/g, "")}` : "";
  return <nav className="mobile-action-bar" aria-label="Quick contact">
    <Link className="mobile-action-primary" href="/start-a-project">Start a project</Link>
    {tel && <a className="mobile-action-icon" href={tel} aria-label={`Call us on ${settings.phone}`}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>
    </a>}
    {wa && <a className="mobile-action-icon mobile-action-wa" href={wa} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp (opens in a new tab)">
      <svg viewBox="0 0 32 32" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M16.02 3C8.85 3 3.03 8.8 3.03 15.95c0 2.29.6 4.52 1.74 6.49L3 29l6.73-1.76a13 13 0 0 0 6.29 1.6h.01c7.16 0 12.98-5.8 12.98-12.95S23.19 3 16.02 3Zm7.6 18.26c-.32.9-1.86 1.72-2.57 1.8-.66.08-1.49.12-2.4-.15-.55-.18-1.26-.41-2.17-.8-3.82-1.65-6.31-5.5-6.5-5.76-.19-.25-1.55-2.06-1.55-3.93s.98-2.79 1.33-3.17c.35-.38.76-.47 1.01-.47h.73c.23 0 .55-.09.86.66.32.76 1.08 2.63 1.17 2.82.1.19.16.41.03.66-.13.25-.19.41-.38.63-.19.22-.4.5-.57.66-.19.19-.39.4-.17.78.22.38.98 1.62 2.11 2.62 1.45 1.29 2.67 1.69 3.05 1.88.38.19.6.16.82-.1.22-.25.95-1.1 1.2-1.48.25-.38.51-.32.86-.19.35.13 2.22 1.05 2.6 1.24.38.19.63.28.73.44.09.16.09.92-.23 1.81Z" /></svg>
    </a>}
  </nav>;
}
