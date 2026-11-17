"use client";

import { useEffect, type ReactNode } from "react";
import { useCmsDesign } from "./use-cms-design";
import { useCmsMediaUrl } from "./cms-media";

export default function CmsDesignProvider({ children }: { children: ReactNode }) {
  const design = useCmsDesign();
  const faviconUrl = useCmsMediaUrl(design.faviconUrl);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--ref-paper", design.paper);
    root.style.setProperty("--ref-paper-deep", design.paperDeep);
    root.style.setProperty("--ref-ink", design.ink);
    root.style.setProperty("--ref-muted", design.muted);
    root.style.setProperty("--ref-green", design.accent);
    root.style.setProperty("--ref-accent", design.accent);
    root.style.setProperty("--ref-blue", design.accentSoft);
    root.style.setProperty("--ref-navy", design.dark);
    root.style.setProperty("--ref-dark", design.darkAlt);
    root.style.setProperty("--ref-font", `"${design.font}", sans-serif`);
    root.style.setProperty("--ref-display-font", `"${design.displayFont}", sans-serif`);
    root.style.setProperty("--ref-content-width", `${design.contentWidth}px`);
    root.style.setProperty("--ref-radius", `${design.cornerRadius}px`);
    const scale = (value: number | undefined) => String(Math.min(2, Math.max(0.7, (value ?? 100) / 100)));
    root.style.setProperty("--ts-heading", scale(design.headingSize));
    root.style.setProperty("--ts-sub", scale(design.subheadingSize));
    root.style.setProperty("--ts-body", scale(design.bodySize));

    let favicon = document.querySelector<HTMLLinkElement>("link[data-cms-favicon]");
    if (faviconUrl) {
      if (!favicon) {
        favicon = document.createElement("link");
        favicon.rel = "icon";
        favicon.dataset.cmsFavicon = "true";
        document.head.append(favicon);
      }
      favicon.href = faviconUrl;
    } else {
      favicon?.remove();
    }
  }, [design, faviconUrl]);

  return children;
}