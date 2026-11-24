"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Md } from "./cms-render";

export type GalleryPhoto = {
  url: string;
  alt: string;
  caption?: string;
  credit?: string;
  focal?: string;
  width?: number;
  height?: number;
  /** Which album the photo belongs to, shown in the viewer on the all-photos wall. */
  album?: string;
  albumHref?: string;
};

type Variant = "masonry" | "mosaic";

/**
 * Photos with an accessible full-screen viewer (arrow keys, Escape, swipe).
 * "masonry" keeps each photo's own shape in flowing columns; "mosaic" is a
 * five-photo feature layout with one large photo.
 */
export default function GalleryGrid({ photos, variant = "masonry", label }: { photos: GalleryPhoto[]; variant?: Variant; label?: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const touchStart = useRef<number | null>(null);
  const shown = variant === "mosaic" ? photos.slice(0, 5) : photos;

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

  // Load the next and previous photos early, so moving through the viewer feels instant.
  useEffect(() => {
    if (open === null || photos.length < 2) return;
    for (const i of [open + 1, open - 1]) {
      const p = photos[(i + photos.length) % photos.length];
      const img = new Image();
      img.src = p.url;
    }
  }, [open, photos]);

  const current = open === null ? null : photos[open];

  return <>
    <div className={`gallery-${variant}`} aria-label={label}>
      {shown.map((photo, index) => <button
        type="button"
        key={`${photo.url}-${index}`}
        className="gallery-tile"
        onClick={(event) => { triggerRef.current = event.currentTarget; setOpen(index); }}
        aria-label={`Open photo ${index + 1} of ${photos.length}${photo.caption ? `: ${photo.caption}` : ""}`}
        style={variant === "masonry" && photo.width && photo.height ? { aspectRatio: `${photo.width} / ${photo.height}` } : undefined}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.url} alt={photo.alt} width={photo.width} height={photo.height} loading={index < 4 ? "eager" : "lazy"} decoding="async" style={{ objectPosition: photo.focal }} />
        {photo.caption && variant === "masonry" && <span className="gallery-tile-caption"><Md text={photo.caption} /></span>}
        {variant === "mosaic" && index === 4 && photos.length > 5 && <span className="gallery-tile-more">+{photos.length - 5} more</span>}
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
        <img key={current.url} src={current.url} alt={current.alt} />
        <figcaption>
          <span>{current.caption ? <Md text={current.caption} /> : null}{current.album && <>{current.caption ? " · " : ""}{current.albumHref ? <a href={current.albumHref}><Md text={current.album} /></a> : current.album}</>}</span>
          {current.credit && <small>Photo: <Md text={current.credit} /></small>}
          <small>{(open ?? 0) + 1} / {photos.length}</small>
        </figcaption>
      </figure>}
      <button type="button" className="cms-lightbox-close" onClick={close} aria-label="Close photo viewer">×</button>
      {photos.length > 1 && <>
        <button type="button" className="cms-lightbox-prev" onClick={() => step(-1)} aria-label="Previous photo">‹</button>
        <button type="button" className="cms-lightbox-next" onClick={() => step(1)} aria-label="Next photo">›</button>
      </>}
    </dialog>
  </>;
}

/** Every photo across the albums, with buttons to show one album at a time. */
export function PhotoWall({ photos, albums }: { photos: GalleryPhoto[]; albums: string[] }) {
  const [filter, setFilter] = useState("");
  const [count, setCount] = useState(24);
  const list = useMemo(() => (filter ? photos.filter((p) => p.album === filter) : photos), [photos, filter]);
  return <div className="photo-wall">
    {albums.length > 1 && <div className="photo-wall-filters" role="group" aria-label="Show photos from">
      <button type="button" aria-pressed={!filter} onClick={() => { setFilter(""); setCount(24); }}>All <span>{photos.length}</span></button>
      {albums.map((a) => <button type="button" key={a} aria-pressed={filter === a} onClick={() => { setFilter(a); setCount(24); }}><Md text={a} /> <span>{photos.filter((p) => p.album === a).length}</span></button>)}
    </div>}
    <GalleryGrid key={filter} photos={list.slice(0, count)} label={filter || "All photos"} />
    {list.length > count && <div className="photo-wall-more"><button type="button" className="reference-pill" onClick={() => setCount((c) => c + 24)}>Show more photos</button></div>}
  </div>;
}
