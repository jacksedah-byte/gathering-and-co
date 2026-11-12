import type { ReactNode } from "react";

/**
 * Small line icons with gentle motion. Each has a quiet idle loop and a livelier
 * movement when its link or card is hovered or focused. Motion stops entirely for
 * visitors who ask for reduced motion. Icons are decorative (aria-hidden).
 */
export type IconName =
  | "calendar" | "chat" | "mic" | "users" | "globe" | "heart" | "building" | "spark"
  | "compass" | "megaphone" | "mail" | "target" | "bulb" | "handshake" | "ticket" | "clipboard";

const PATHS: Record<IconName, ReactNode> = {
  calendar: <>
    <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
    <path d="M3.5 9.5h17" />
    <path className="ai-ring" d="M8 3v4" /><path className="ai-ring ai-ring-b" d="M16 3v4" />
    <path className="ai-check" d="m8.6 14.6 2.2 2.2 4.6-4.6" />
  </>,
  chat: <>
    <path d="M20.5 11.5c0 4.1-3.8 7.5-8.5 7.5-1.2 0-2.3-.2-3.3-.6L4 19.8l1.3-3.6A7 7 0 0 1 3.5 11.5C3.5 7.4 7.3 4 12 4s8.5 3.4 8.5 7.5Z" />
    <circle className="ai-dot ai-dot-1" cx="8.5" cy="11.6" r="1" />
    <circle className="ai-dot ai-dot-2" cx="12" cy="11.6" r="1" />
    <circle className="ai-dot ai-dot-3" cx="15.5" cy="11.6" r="1" />
  </>,
  mic: <>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6" />
    <path className="ai-wave ai-wave-1" d="M2.5 8.5v3" /><path className="ai-wave ai-wave-2" d="M21.5 8.5v3" />
  </>,
  users: <>
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3 20c.4-3.4 2.9-5.6 6-5.6s5.6 2.2 6 5.6" />
    <g className="ai-nudge"><circle cx="17" cy="9" r="2.6" /><path d="M16.2 14.5c2.6-.2 4.5 1.6 4.9 4.6" /></g>
  </>,
  globe: <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M3.5 12h17" />
    <ellipse className="ai-spin-x" cx="12" cy="12" rx="3.8" ry="8.5" />
  </>,
  heart: <path className="ai-beat" d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10Z" />,
  building: <>
    <path d="M3.5 20.5h17M5 20.5V10M19 20.5V10M9 20.5V10M15 20.5V10" />
    <path d="m12 3.5 8.5 5h-17Z" />
    <circle className="ai-glint" cx="12" cy="6.6" r=".9" />
  </>,
  spark: <>
    <path className="ai-twinkle" d="M12 3.5c.6 4 2.5 6 6.5 6.5-4 .6-6 2.5-6.5 6.5-.6-4-2.5-6-6.5-6.5 4-.5 6-2.5 6.5-6.5Z" />
    <path className="ai-twinkle ai-twinkle-b" d="M18.5 15.5c.2 1.4.9 2.1 2.3 2.3-1.4.2-2.1.9-2.3 2.3-.2-1.4-.9-2.1-2.3-2.3 1.4-.2 2.1-.9 2.3-2.3Z" />
  </>,
  compass: <>
    <circle cx="12" cy="12" r="8.5" />
    <path className="ai-needle" d="m14.8 9.2-1.6 4-4 1.6 1.6-4Z" />
  </>,
  megaphone: <>
    <path d="M4 10v4h3l7 4V6L7 10Z" />
    <path d="M7 14l1 5h2.5" />
    <path className="ai-wave ai-wave-1" d="M17.5 9.5a3.5 3.5 0 0 1 0 5" />
    <path className="ai-wave ai-wave-2" d="M19.8 7.2a7 7 0 0 1 0 9.6" />
  </>,
  mail: <>
    <rect x="3.5" y="6" width="17" height="12.5" rx="2" />
    <path className="ai-flap" d="m4 7 8 6 8-6" />
  </>,
  target: <>
    <circle className="ai-ripple" cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1.6" />
  </>,
  bulb: <>
    <path d="M9 17.5h6M10 20.5h4" />
    <path d="M12 3.5a5.5 5.5 0 0 0-3.2 10c.5.4.7.9.7 1.5v.5h5V15c0-.6.2-1.1.7-1.5A5.5 5.5 0 0 0 12 3.5Z" />
    <path className="ai-glow" d="M12 1v.01M4.5 4.5l.01.01M19.5 4.5l-.01.01M2 11h.01M22 11h-.01" />
  </>,
  handshake: <>
    <path d="m2.5 11 4-4 3 1.5h2.5" />
    <path d="m21.5 11-4-4-4.5 1.6-3.4 3a1.3 1.3 0 0 0 1.8 1.9l2.1-1.4" />
    <path className="ai-shake" d="m6.5 13.5 4 4a1.4 1.4 0 0 0 2-2M13 13l2.6 2.6a1.4 1.4 0 0 0 2-2l-.6-.6M17.5 11l1 1" />
  </>,
  ticket: <>
    <path d="M3.5 8a2 2 0 0 0 0 4v0a2 2 0 0 1 0 4V18a1 1 0 0 0 1 1h15a1 1 0 0 0 1-1v-2a2 2 0 0 1 0-4 2 2 0 0 0 0-4V6a1 1 0 0 0-1-1h-15a1 1 0 0 0-1 1Z" transform="translate(0 -.5)" />
    <path className="ai-dash" d="M14.5 5v14" strokeDasharray="1.8 2" />
  </>,
  clipboard: <>
    <rect x="5" y="4.5" width="14" height="16.5" rx="2" />
    <path d="M9 4.5V3h6v1.5" />
    <path className="ai-draw" d="m8.6 13 2.3 2.3 4.6-4.6" />
  </>,
};

export function AnimatedIcon({ name, className = "" }: { name: IconName; className?: string }) {
  return <svg className={`anim-icon anim-icon-${name} ${className}`.trim()} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {PATHS[name]}
  </svg>;
}

/** An icon in a soft round badge, for cards and stat tiles. */
export function IconBadge({ name, tone = "light" }: { name: IconName; tone?: "light" | "dark" }) {
  return <span className={`icon-badge icon-badge-${tone}`} aria-hidden="true"><AnimatedIcon name={name} /></span>;
}
