"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Md } from "./cms-render";

export type GalleryPhoto = {
  url: string;
  alt: string;
  caption?: string;
  credit?: string;
  focal?: string;
  width?: number;
  height?: number;
};

/** A photo grid with an accessible full-screen viewer (arrow keys, Escape, swipe). */
export default function GalleryGrid({ photos }: { photos: GalleryPhoto[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const touchStart = useRef<number | null>(null);

  const close = useCallback(() => {
    dialogRef.current?.close();
    setOpen(null);
    triggerRef.current?.focus();
  }, []);
  const step = useCallback((delta: number) => setOpen((current) => current === null ? current : (current + delta + photos.length) % photos.length), [photos.length]);

  useEffect(() => {
    if (open === null) return;
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, step]);

  const current = open === null ? null : photos[open];

  return <>
    <div className="cms-gallery-grid">
      {photos.map((photo, index) => <button
        type="button"
        key={`${photo.url}-${index}`}
        className="cms-gallery-tile"
        onClick={(event) => { triggerRef.current = event.currentTarget; setOpen(index); }}
        aria-label={`Open photo ${index + 1} of ${photos.length}${photo.caption ? `: ${photo.caption}` : ""}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.url} alt={photo.alt} loading="lazy" decoding="async" style={{ objectPosition: photo.focal }} />
      </button>)}
    </div>
    <dialog
      ref={dialogRef}
      className="cms-lightbox"
      aria-label="Photo viewer"
      onClose={() => setOpen(null)}
      onCancel={(event) => { event.preventDefault(); close(); }}
      onClick={(event) => { if (event.target === dialogRef.current) close(); }}
      onTouchStart={(event) => { touchStart.current = event.touches[0]?.clientX ?? null; }}
      onTouchEnd={(event) => {
        const start = touchStart.current;
        const end = event.changedTouches[0]?.clientX;
        if (start !== null && end !== undefined && Math.abs(end - start) > 50) step(end < start ? 1 : -1);
        touchStart.current = null;
      }}
    >
      {current && <figure>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={current.url} alt={current.alt} />
        <figcaption><span><Md text={current.caption} /></span>{current.credit && <small>Photo: {current.credit}</small>}<small>{(open ?? 0) + 1} / {photos.length}</small></figcaption>
      </figure>}
      <button type="button" className="cms-lightbox-close" onClick={close} aria-label="Close photo viewer">×</button>
      {photos.length > 1 && <>
        <button type="button" className="cms-lightbox-prev" onClick={() => step(-1)} aria-label="Previous photo">‹</button>
        <button type="button" className="cms-lightbox-next" onClick={() => step(1)} aria-label="Next photo">›</button>
      </>}
    </dialog>
  </>;
}
