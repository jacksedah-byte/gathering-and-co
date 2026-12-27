"use client";

import { useEffect } from "react";

/**
 * Brings every page up to the homepage's finish without touching each page's markup:
 *  - section kickers get the green line that draws in,
 *  - emphasised words in section headings get the hand-drawn green underline,
 *  - headings, copy, cards, rows and photos rise in as they scroll into view, in a short stagger,
 *  - figures such as "600+" count up the first time they are seen.
 * Elements already animated by the homepage scenes (data-motion) are left alone.
 * Nothing is hidden until this script runs, so pages still read fine without it.
 */

const PAGE_SCOPE = ".reference-subpage-body, .route-main";
const ITEM = "article, li, details, [class*='-card'], [class*='-row'], [class*='-panel'], [class*='-tile'], [class*='-item']";
const SKIP = "[data-motion], .reference-hero, .partner-room, .closing-cta, header, footer, nav, form, .cms-page-builder-editor";
const COUNT = /^(\D{0,2})(\d{1,3}(?:,\d{3})*|\d+)(\D{0,3})$/;

function skip(el: Element) {
  return Boolean(el.closest(SKIP)) || el.closest("[data-reveal]") !== null;
}

function markReveal(el: Element, kind: string, index = 0) {
  if (el.hasAttribute("data-reveal") || skip(el)) return false;
  el.setAttribute("data-reveal", kind);
  (el as HTMLElement).style.setProperty("--i", String(Math.min(index, 8)));
  return true;
}

function countUp(el: HTMLElement) {
  const text = (el.dataset.final ?? el.textContent ?? "").trim();
  const match = COUNT.exec(text);
  if (!match || el.dataset.counted) return;
  el.dataset.counted = "1";
  const [, before, digits, after] = match;
  const target = Number(digits.replace(/,/g, ""));
  if (!Number.isFinite(target) || target < 2) return;
  const withCommas = digits.includes(",");
  const start = performance.now();
  const duration = Math.min(1800, 700 + target * 2);
  const frame = (now: number) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    const value = Math.round(target * eased);
    el.textContent = `${before}${withCommas ? value.toLocaleString("en-GB") : value}${after}`;
    if (t < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

export default function SitePolish() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.querySelector<HTMLElement>(".reference-site");
    if (!root) return;

    const seen = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        el.setAttribute("data-in", "");
        seen.unobserve(el);
        if (el.dataset.count === "1" && !reduce) countUp(el);
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });

    const scan = () => {
      // Kickers and heading underlines, across the whole site (homepage sections included).
      root.querySelectorAll<HTMLElement>("main .eyebrow, main .reference-kicker").forEach((el) => {
        if (el.classList.contains("kicker-draw") || el.closest(".reference-hero, .partner-room, .closing-cta, article, li, [class*='-card'], form")) return;
        if (el.querySelector("span[aria-hidden='true']")) return;
        el.classList.add("kicker-draw");
        seen.observe(el);
      });
      root.querySelectorAll<HTMLElement>("main h2 em").forEach((el) => {
        if (el.classList.contains("swoosh") || el.closest(".reference-hero, .partner-room, .closing-cta, [class*='-card']")) return;
        el.classList.add("swoosh");
        seen.observe(el);
      });

      // Reveals on the inner pages only; the homepage has its own choreographed scenes.
      root.querySelectorAll<HTMLElement>(PAGE_SCOPE).forEach((scope) => {
        scope.querySelectorAll<HTMLElement>("section, .route-banner, .cms-page-body").forEach((section) => {
          const heading = section.querySelector<HTMLElement>(":scope > .route-section-heading, :scope > .reference-section-head, :scope > div > h2, :scope > h2");
          const head = heading?.matches("h2") && heading.parentElement !== section ? heading.parentElement : heading;
          if (head && markReveal(head, "head")) seen.observe(head);

          section.querySelectorAll<HTMLElement>(":scope > p, :scope > div > p, .route-large-copy").forEach((p, i) => {
            if (markReveal(p, "copy", i)) seen.observe(p);
          });

          const parents = new Map<Element, number>();
          section.querySelectorAll<HTMLElement>(ITEM).forEach((item) => {
            if (item.parentElement?.closest(ITEM) && item.parentElement.closest(ITEM) !== item) return; // only the outer card
            const parent = item.parentElement ?? section;
            const index = parents.get(parent) ?? 0;
            parents.set(parent, index + 1);
            if (markReveal(item, "card", index)) seen.observe(item);
          });

          section.querySelectorAll<HTMLElement>("img, [class*='-photo'], figure").forEach((photo) => {
            if (photo.closest("[data-reveal]")) return;
            if (markReveal(photo, "photo")) seen.observe(photo);
          });
        });
      });

      // Figures that count up.
      root.querySelectorAll<HTMLElement>("main strong, main b, main [class*='stat'] span, main [class*='number']").forEach((el) => {
        if (el.dataset.count || el.children.length || el.closest(".reference-hero, form, nav")) return;
        if (!COUNT.test(el.textContent?.trim() ?? "")) return;
        el.dataset.count = "1";
        if (!reduce && el.getBoundingClientRect().top > window.innerHeight) {
          const m = COUNT.exec(el.textContent?.trim() ?? "");
          if (m && Number(m[2].replace(/,/g, "")) >= 2) { el.dataset.final = el.textContent ?? ""; el.textContent = `${m[1]}0${m[3]}`; el.dataset.from = "0"; }
        }
        seen.observe(el);
      });
    };

    const scanAll = () => {
      scan();
      // Re-observe anything marked earlier (for example by a previous mount) that has not been seen yet.
      root.querySelectorAll("[data-reveal]:not([data-in]), .kicker-draw:not([data-in]), em.swoosh:not([data-in]), [data-count]:not([data-counted]):not([data-in])").forEach((el) => seen.observe(el));
    };

    scanAll();
    document.documentElement.classList.add("polish-ready");

    let pending = 0;
    const observer = new MutationObserver((records) => {
      if (records.every((r) => (r.target as HTMLElement).dataset?.count)) return;
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(scanAll);
    });
    observer.observe(root, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      seen.disconnect();
      cancelAnimationFrame(pending);
    };
  }, []);

  return null;
}
