"use client";

import { useSyncExternalStore } from "react";
import { activeSeason, nairobiDay } from "./seasons";
import { useCmsSiteSettings } from "./use-cms-site-settings";

const noSubscribe = () => () => {};
// Today's date in Nairobi, read in the browser only (pages are prerendered, so render-time clocks are avoided).
const readToday = () => nairobiDay(Date.now());
const readPreview = () => {
  try { return new URLSearchParams(window.location.search).get("season"); } catch { return null; }
};

/**
 * The season on now. `serverNow` (a cached server clock) lets a prerendered page show the season
 * from the first paint; without it the browser's date is used once the page has loaded.
 */
export function useSeason(serverNow?: number) {
  const settings = useCmsSiteSettings();
  const clientDay = useSyncExternalStore(noSubscribe, readToday, () => null);
  const preview = useSyncExternalStore(noSubscribe, readPreview, () => null);
  const day = clientDay ?? (typeof serverNow === "number" ? nairobiDay(serverNow) : null);
  return activeSeason(settings.extras, day, preview);
}
