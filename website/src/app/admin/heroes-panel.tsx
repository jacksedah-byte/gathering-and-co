"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import CmsMediaField from "../cms-media-field";
import { useCmsMediaUrl } from "../cms-media";
import { heroImageFor } from "../page-frame-client";
import { Md } from "../cms-render";
import { Button, Card, FieldShell, Loading, Notice, PageHeader, errorMessage, useUi } from "./cms-ui";
import { FormatBar, FormatPreview } from "./entry-fields";
import { useCms } from "./cms-context";

/** Every page on the website that has a hero at the top, in the order of the menu. */
const SITE_PAGES: { slug: string; name: string; group: string }[] = [
  { slug: "home", name: "Homepage", group: "Main pages" },
  { slug: "our-story", name: "Our Story", group: "Main pages" },
  { slug: "our-team", name: "Our Team", group: "Main pages" },
  { slug: "what-we-do", name: "What We Do", group: "Main pages" },
  { slug: "experiences", name: "Experiences & Work", group: "Main pages" },
  { slug: "platforms", name: "Our Platforms", group: "Main pages" },
  { slug: "events", name: "Events", group: "Main pages" },
  { slug: "insights", name: "Insights", group: "Main pages" },
  { slug: "partnerships", name: "Partnerships", group: "Main pages" },
  { slug: "work-with-us", name: "Work With Us", group: "Main pages" },
  { slug: "start-a-project", name: "Start a Project", group: "Main pages" },
  { slug: "contact", name: "Contact", group: "Main pages" },
  { slug: "gallery", name: "Gallery", group: "Resources" },
  { slug: "press", name: "Press", group: "Resources" },
  { slug: "resources", name: "Downloads", group: "Resources" },
  { slug: "media-kit", name: "Media Kit", group: "Resources" },
  { slug: "faqs", name: "FAQs", group: "Resources" },
  { slug: "thank-you", name: "Thank you (after a form)", group: "Other pages" },
  { slug: "privacy-policy", name: "Privacy Notice", group: "Other pages" },
  { slug: "terms-and-conditions", name: "Website Terms", group: "Other pages" },
  { slug: "accessibility", name: "Accessibility", group: "Other pages" },
  { slug: "complaints", name: "Complaints", group: "Other pages" },
  { slug: "your-data", name: "Your data", group: "Other pages" },
  { slug: "unsubscribe", name: "Newsletter unsubscribe", group: "Other pages" },
  { slug: "not-found", name: "Page not found (404)", group: "Other pages" },
];

const HOME_PHOTO = "https://images.unsplash.com/photo-1638957835514-224c57ffe617?auto=format&fit=crop&w=2000&q=85";

type Hero = {
  image?: string;
  title?: string;
  lead?: string;
  heroEyebrow?: string;
  primaryActionLabel?: string;
  primaryActionUrl?: string;
  secondaryActionLabel?: string;
  secondaryActionUrl?: string;
  heroProofPoints?: string[];
  heroCaptionOne?: string;
  heroCaptionTwo?: string;
  heroBottomLeft?: string;
  heroBottomRight?: string;
};

type Saved = Record<string, { recordId: string; status: string; updatedAt: number; updatedBy: string; content: Hero & Record<string, unknown> }>;

const pathFor = (slug: string) => (slug === "home" ? "/" : `/${slug}`);

function Thumb({ image, slug }: { image?: string; slug: string }) {
  const url = useCmsMediaUrl(image);
  const src = url || (slug === "home" ? HOME_PHOTO : heroImageFor(slug));
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="hero-card-photo" src={src} alt="" loading="lazy" />;
}

export default function HeroesPanel() {
  const { canEdit } = useCms();
  const saved = useQuery(api.cms.listHeroes, {}) as Saved | undefined;
  const [open, setOpen] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const editable = canEdit("pages");

  const pages = useMemo(() => {
    const custom = Object.keys(saved ?? {}).filter((slug) => slug.startsWith("pages/")).map((slug) => ({ slug, name: `Custom page: ${slug.slice(6)}`, group: "Custom pages" }));
    const all = [...SITE_PAGES, ...custom];
    const q = query.trim().toLowerCase();
    return q ? all.filter((page) => `${page.name} ${page.slug}`.toLowerCase().includes(q)) : all;
  }, [saved, query]);

  if (saved === undefined) return <Loading label="Loading pages" />;
  const groups = [...new Set(pages.map((page) => page.group))];
  const current = open ? [...SITE_PAGES, ...pages].find((page) => page.slug === open) : null;

  return <div className="cms-heroes">
    <PageHeader kicker="Website" title="Hero images & banners" description="The big photo and wording at the top of every page. Choose a page, replace its photo or wording, and save. It goes live straight away, and visitors see the new version from the first load." />
    {!editable && <Notice tone="info">You can view heroes but not change them. Ask an Owner for access.</Notice>}
    <div className="cms-heroes-toolbar"><input className="cms-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a page…" aria-label="Find a page" /></div>
    {groups.map((group) => <Card key={group} title={group}>
      <div className="hero-grid">
        {pages.filter((page) => page.group === group).map((page) => {
          const record = saved[page.slug];
          const content = record?.status === "Published" ? record.content : undefined;
          return <button type="button" key={page.slug} className="hero-card" onClick={() => setOpen(page.slug)}>
            <Thumb image={content?.image} slug={page.slug} />
            <span className="hero-card-copy">
              <b>{page.name}</b>
              <small>{pathFor(page.slug)}</small>
              <span className={content?.image ? "cms-pill cms-pill-green" : "cms-pill cms-pill-grey"}>{content?.image ? "Your photo" : "Built-in photo"}</span>
              {content?.title && <span className="hero-card-headline"><Md text={content.title} /></span>}
            </span>
          </button>;
        })}
      </div>
    </Card>)}
    {current && <HeroEditor key={current.slug} slug={current.slug} name={current.name} saved={saved[current.slug]} editable={editable} onClose={() => setOpen(null)} />}
  </div>;
}

function TextInput({ label, value, onChange, help, placeholder, multiline, formatted = true, disabled }: { label: string; value: string; onChange: (value: string) => void; help?: string; placeholder?: string; multiline?: boolean; formatted?: boolean; disabled?: boolean }) {
  return <FieldShell label={label} help={help}>
    {(id, describedBy) => <>
      {formatted && <FormatBar id={id} label={label} value={value} onChange={(next) => onChange(String(next ?? ""))} disabled={disabled} />}
      {multiline
        ? <textarea id={id} aria-describedby={describedBy} rows={3} value={value} placeholder={placeholder} disabled={disabled} onChange={(event) => onChange(event.target.value)} />
        : <input id={id} aria-describedby={describedBy} value={value} placeholder={placeholder} disabled={disabled} onChange={(event) => onChange(event.target.value)} />}
      {formatted && <FormatPreview value={value} />}
    </>}
  </FieldShell>;
}

function HeroEditor({ slug, name, saved, editable, onClose }: { slug: string; name: string; saved?: Saved[string]; editable: boolean; onClose: () => void }) {
  const { toast } = useUi();
  const saveHero = useMutation(api.cms.saveHero);
  const start: Hero = saved?.content ?? {};
  const [hero, setHero] = useState<Hero>({
    image: start.image, title: start.title, lead: start.lead, heroEyebrow: start.heroEyebrow,
    primaryActionLabel: start.primaryActionLabel, primaryActionUrl: start.primaryActionUrl,
    secondaryActionLabel: start.secondaryActionLabel, secondaryActionUrl: start.secondaryActionUrl,
    heroProofPoints: start.heroProofPoints, heroCaptionOne: start.heroCaptionOne, heroCaptionTwo: start.heroCaptionTwo,
    heroBottomLeft: start.heroBottomLeft, heroBottomRight: start.heroBottomRight,
  });
  const [busy, setBusy] = useState(false);
  const set = (key: keyof Hero) => (value: string) => setHero((current) => ({ ...current, [key]: value }));
  const previewUrl = useCmsMediaUrl(hero.image);
  const photo = previewUrl || (slug === "home" ? HOME_PHOTO : heroImageFor(slug));
  const draftOnly = saved && saved.status !== "Published";

  const save = async () => {
    setBusy(true);
    try {
      await saveHero({ slug, pageName: name, hero: { ...hero, heroProofPoints: (hero.heroProofPoints ?? []).filter((point) => point.trim()) } });
      toast(`${name}: hero saved and live`);
      onClose();
    } catch (error) {
      toast(errorMessage(error, "The hero could not be saved."), "error");
    } finally {
      setBusy(false);
    }
  };

  return <div className="editor-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="editor-panel hero-editor" role="dialog" aria-modal="true" aria-labelledby="hero-editor-title">
      <div className="editor-heading">
        <div><p className="admin-kicker">HERO · {pathFor(slug)}</p><h2 id="hero-editor-title">{name}</h2></div>
        <button type="button" aria-label="Close" onClick={onClose}>×</button>
      </div>
      <div className="hero-editor-body">
        <div className="hero-editor-preview" style={{ backgroundImage: `linear-gradient(90deg, rgba(31,57,84,.95), rgba(31,57,84,.55) 55%, rgba(31,57,84,.1)), url("${photo}")` }}>
          <p className="hero-preview-kicker"><Md text={hero.heroEyebrow || (slug === "home" ? "Nairobi · Across Africa · Beyond" : `${name} · The Gathering & Co.`)} /></p>
          <p className="hero-preview-title">{hero.title ? <Md text={hero.title} /> : <em>The page’s built-in headline</em>}</p>
          {hero.lead && <p className="hero-preview-lead"><Md text={hero.lead} /></p>}
        </div>
        {draftOnly && <Notice tone="warning">This page has unpublished changes in Pages. Saving the hero publishes the page with them.</Notice>}
        <div className="cms-form-grid">
          <div className="cms-field">
            <CmsMediaField label="Hero photo" kind="image" value={hero.image ?? ""} onChange={(image) => setHero((current) => ({ ...current, image: image || undefined }))} helpText="Upload a wide landscape photo (at least 2000 px wide). Set the focal point in the Media library to keep faces in view." disabled={!editable} />
            {hero.image && <Button size="sm" variant="ghost" onClick={() => setHero((current) => ({ ...current, image: undefined }))} disabled={!editable}>Use the built-in photo instead</Button>}
          </div>
          <TextInput label="Small line above the headline" value={hero.heroEyebrow ?? ""} onChange={set("heroEyebrow")} placeholder={slug === "home" ? "Nairobi · Across Africa · Beyond" : `${name} · The Gathering & Co.`} disabled={!editable} />
          <TextInput label="Headline" value={hero.title ?? ""} onChange={set("title")} help="Leave empty to keep the page's built-in headline. Select words and press A+ to make key words bigger." disabled={!editable} />
          <TextInput label="Introduction under the headline" value={hero.lead ?? ""} onChange={set("lead")} multiline help="Leave empty to keep the built-in introduction." disabled={!editable} />
          <div className="cms-form-pair">
            <TextInput label="Main button text" value={hero.primaryActionLabel ?? ""} onChange={set("primaryActionLabel")} formatted={false} disabled={!editable} />
            <TextInput label="Main button link" value={hero.primaryActionUrl ?? ""} onChange={set("primaryActionUrl")} placeholder="/start-a-project" formatted={false} disabled={!editable} />
            <TextInput label="Second button text" value={hero.secondaryActionLabel ?? ""} onChange={set("secondaryActionLabel")} formatted={false} disabled={!editable} />
            <TextInput label="Second button link" value={hero.secondaryActionUrl ?? ""} onChange={set("secondaryActionUrl")} placeholder="/contact" formatted={false} disabled={!editable} />
          </div>
          <TextInput label="Numbered points (one per line)" value={(hero.heroProofPoints ?? []).join("\n")} onChange={(value) => setHero((current) => ({ ...current, heroProofPoints: value.split("\n") }))} multiline formatted={false} help="Shown as 01, 02… under the buttons. Leave empty for the built-in points." disabled={!editable} />
          <div className="cms-form-pair">
            <TextInput label="Photo caption 1" value={hero.heroCaptionOne ?? ""} onChange={set("heroCaptionOne")} disabled={!editable} />
            <TextInput label="Photo caption 2" value={hero.heroCaptionTwo ?? ""} onChange={set("heroCaptionTwo")} disabled={!editable} />
            <TextInput label="Bottom label, left" value={hero.heroBottomLeft ?? ""} onChange={set("heroBottomLeft")} formatted={false} disabled={!editable} />
            <TextInput label="Bottom label, right" value={hero.heroBottomRight ?? ""} onChange={set("heroBottomRight")} formatted={false} disabled={!editable} />
          </div>
        </div>
      </div>
      <div className="hero-editor-actions">
        <a className="cms-button cms-button-ghost cms-button-md" href={pathFor(slug)} target="_blank" rel="noopener noreferrer">View page</a>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" busy={busy} onClick={() => void save()} disabled={!editable}>Save and publish</Button>
      </div>
    </section>
  </div>;
}
