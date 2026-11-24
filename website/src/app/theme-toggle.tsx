"use client";

import { useEffect, useState } from "react";

type Theme = "dark" | "light";

/** Switches the site between dark (the default) and light, and remembers the choice on this device. */
export default function ThemeToggle({ className = "" }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>("dark");
  useEffect(() => {
    const frame = requestAnimationFrame(() => setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark"));
    return () => cancelAnimationFrame(frame);
  }, []);
  const next: Theme = theme === "dark" ? "light" : "dark";
  return <button
    type="button"
    className={`theme-toggle ${className}`}
    aria-label={`Switch to ${next} mode`}
    title={`Switch to ${next} mode`}
    onClick={() => {
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("tgc-theme", next); } catch { /* private browsing: the choice lasts for this visit */ }
      setTheme(next);
    }}
  >
    {theme === "dark"
      ? <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" /></svg>
      : <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6z" /></svg>}
    <span className="theme-toggle-label">{theme === "dark" ? "Light" : "Dark"}</span>
  </button>;
}
