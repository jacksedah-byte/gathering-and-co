"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Md } from "./cms-render";
import { SocialIcon } from "./social-icons";

export type TeamPerson = {
  id: string;
  name: string;
  role: string;
  photo?: { url: string; alt: string; focal: string };
  initials: string;
  bio: string[];
  note: string;
  links: { platform: string; href: string }[];
};

function Socials({ person, size }: { person: TeamPerson; size?: "small" }) {
  if (!person.links.length) return null;
  return <ul className={`team-socials${size ? " team-socials-small" : ""}`} aria-label={`${person.name} online`}>
    {person.links.map((link) => <li key={link.href}><a href={link.href} target={link.href.startsWith("https://") ? "_blank" : undefined} rel="noopener noreferrer" aria-label={`${link.platform}: ${person.name}`} title={link.platform} onClick={(event) => event.stopPropagation()}><SocialIcon platform={link.platform} /></a></li>)}
  </ul>;
}

function Portrait({ person, className }: { person: TeamPerson; className: string }) {
  return <span className={className}>
    {person.photo
      // eslint-disable-next-line @next/next/no-img-element
      ? <img src={person.photo.url} alt={person.photo.alt} loading="lazy" decoding="async" style={{ objectPosition: person.photo.focal }} />
      : <span className="people-initials" aria-hidden="true"><Md text={person.initials} /></span>}
  </span>;
}

/**
 * One group of people, side by side as equal cards so no one reads as ranked above anyone else.
 * Selecting a card opens their full profile in a viewer that can step through the group.
 */
export default function TeamPeople({ people, group }: { people: TeamPerson[]; group: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const close = useCallback(() => {
    dialogRef.current?.close();
    setOpen(null);
    triggerRef.current?.focus();
  }, []);
  const step = useCallback((delta: number) => setOpen((i) => (i === null ? i : (i + delta + people.length) % people.length)), [people.length]);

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

  const current = open === null ? null : people[open];

  // Show a "scroll to read more" hint while part of the profile is still below the fold.
  const scrollRef = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const checkMore = useCallback(() => {
    const el = scrollRef.current;
    setMore(Boolean(el && el.scrollHeight - el.scrollTop - el.clientHeight > 24));
  }, []);
  useEffect(() => {
    if (open === null) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = 0;
    const id = window.setTimeout(checkMore, 60);
    window.addEventListener("resize", checkMore);
    return () => { window.clearTimeout(id); window.removeEventListener("resize", checkMore); };
  }, [open, checkMore]);

  return <>
    <div className={`people-grid people-count-${Math.min(people.length, 4)}`}>
      {people.map((person, index) => {
        const show = (event: React.MouseEvent<HTMLButtonElement>) => { triggerRef.current = event.currentTarget; setOpen(index); };
        return <article key={person.id} className="people-card" style={{ "--i": index } as React.CSSProperties}>
          <button type="button" className="people-open" aria-haspopup="dialog" aria-label={`View profile: ${person.name}${person.role ? `, ${person.role}` : ""}`} onClick={show}>
            <Portrait person={person} className="people-photo" />
            <span className="people-body">
              <span className="people-name"><Md text={person.name} /></span>
              {person.role && <span className="people-role"><Md text={person.role} /></span>}
              {person.bio[0] && <span className="people-teaser"><Md text={person.bio[0]} /></span>}
            </span>
          </button>
          <div className="people-foot">
            <button type="button" className="people-more" aria-haspopup="dialog" onClick={show} tabIndex={-1} aria-hidden="true">View profile <span>→</span></button>
            <Socials person={person} size="small" />
          </div>
        </article>;
      })}
    </div>

    <dialog ref={dialogRef} className="people-viewer" aria-label={current ? `Profile: ${current.name}` : "Profile"} onClose={() => setOpen(null)} onCancel={(event) => { event.preventDefault(); close(); }} onClick={(event) => { if (event.target === dialogRef.current) close(); }}>
      {current && <div className="people-viewer-inner" key={current.id} ref={scrollRef} onScroll={checkMore}>
        <span className="people-viewer-photo">
          {current.photo
            ? <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="people-viewer-backdrop" src={current.photo.url} alt="" aria-hidden="true" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="people-viewer-full" src={current.photo.url} alt={current.photo.alt} decoding="async" onLoad={checkMore} />
            </>
            : <span className="people-initials" aria-hidden="true"><Md text={current.initials} /></span>}
        </span>
        <div className="people-viewer-copy">
          <p className="eyebrow">{group}{people.length > 1 ? ` · ${(open ?? 0) + 1} of ${people.length}` : ""}</p>
          <h2><Md text={current.name} /></h2>
          {current.role && <p className="people-role"><Md text={current.role} /></p>}
          <div className="people-viewer-bio">
            {current.bio.length ? current.bio.map((paragraph, index) => <p key={index}><Md text={paragraph} /></p>) : <p className="profile-pending">A full profile is on its way.</p>}
            {current.note && <p className="profile-pending"><Md text={current.note} /></p>}
          </div>
          <Socials person={current} />
        </div>
      </div>}
      <button type="button" className="people-viewer-close" onClick={close} aria-label="Close profile">×</button>
      <div className="people-viewer-nav">
        <span className="people-viewer-hint" data-done={!more} aria-hidden="true">Scroll to read more ↓</span>
        {people.length > 1 && <div className="people-viewer-nav-buttons">
          <button type="button" onClick={() => step(-1)} aria-label="Previous person">‹</button>
          <button type="button" onClick={() => step(1)} aria-label="Next person">›</button>
        </div>}
      </div>
    </dialog>
  </>;
}
