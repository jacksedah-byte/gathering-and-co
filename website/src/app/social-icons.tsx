import type { ReactNode } from "react";

/** Small line icons for the social networks a team member can link. One look, one weight, so they sit together. */
const ICONS: Record<string, ReactNode> = {
  LinkedIn: <><rect x="3.5" y="3.5" width="17" height="17" rx="4" /><path d="M8 11v5M8 8v.01M12 16v-5M12 13.2a2.4 2.4 0 0 1 4.8 0V16" /></>,
  Instagram: <><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="3.8" /><path d="M17 7v.01" /></>,
  "X (Twitter)": <path d="M5 5l14 14M19 5L5 19" />,
  Facebook: <path d="M14.5 20.5v-7H17l.5-3h-3V9c0-.9.4-1.5 1.6-1.5h1.6V4.9c-.4-.1-1.300-.2-2.300-.2-2.400 0-3.900 1.400-3.900 4v1.800H8.800v3h2.700v7" />,
  TikTok: <path d="M14 4v10.2a3.5 3.5 0 1 1-3.500-3.500M14 4c.3 2.300 1.800 3.800 4.200 4" />,
  YouTube: <><rect x="3" y="6" width="18" height="12" rx="4" /><path d="M10.500 9.500l4 2.500-4 2.500z" /></>,
  WhatsApp: <><path d="M4 20l1.200-4.100A8 8 0 1 1 8.200 18.800z" /><path d="M9.300 8.800c.3 2.700 2.200 4.600 5 5.200l1-1.200-1.800-1-.8.700c-.9-.4-1.600-1.100-2-2l.7-.8-.9-1.900z" /></>,
  Threads: <><circle cx="12" cy="12" r="3.400" /><path d="M15.400 8.600V13a2.100 2.100 0 0 0 4.200 0v-1A7.600 7.600 0 1 0 16.500 18" /></>,
  Telegram: <path d="M20.500 4.500L3.500 11l5.500 2 2 6 3-4 4.500 3.500z" />,
  GitHub: <path d="M8.500 8L4.500 12l4 4M15.500 8l4 4-4 4M13.500 6l-3 12" />,
  Medium: <><ellipse cx="8" cy="12" rx="4.200" ry="5" /><ellipse cx="16" cy="12" rx="1.900" ry="4.800" /><path d="M20.500 8v8" /></>,
  Substack: <path d="M5 4.500h14M5 8.500h14M5 12.500V20l7-4 7 4v-7.500z" />,
  Website: <><circle cx="12" cy="12" r="8.500" /><path d="M3.500 12h17M12 3.500c2.600 2.400 3.800 5.200 3.800 8.500s-1.200 6.100-3.800 8.500c-2.600-2.400-3.800-5.200-3.800-8.500s1.200-6.100 3.800-8.500z" /></>,
  Email: <><rect x="3.500" y="5.500" width="17" height="13" rx="3" /><path d="M4.500 8l7.500 5.500L19.500 8" /></>,
  Other: <path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1" />,
};

export function SocialIcon({ platform }: { platform: string }) {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{ICONS[platform] ?? ICONS.Other}</svg>;
}
