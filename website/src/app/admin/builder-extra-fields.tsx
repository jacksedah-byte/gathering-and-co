"use client";

import type { CmsNavigationItem, CmsPageBlock, CmsPageBlockItem } from "../cms-content";
import CmsMediaField from "../cms-media-field";
import { EMBED_HELP, embedSrc } from "../cms-embeds";
import { BuilderSectionFields2027, SECTION_TYPES_2027 } from "./builder-sections-2027";

type Props = { block: CmsPageBlock; update: (patch: Partial<CmsPageBlock>) => void };

/** Editor fields for the gallery, logo strip, process steps, embed and contact form sections. */
export default function BuilderExtraFields({ block, update }: Props) {
  if (SECTION_TYPES_2027.includes(block.type)) return <BuilderSectionFields2027 block={block} update={update} />;
  return <BuilderExtraFieldsInner block={block} update={update} />;
}

function BuilderExtraFieldsInner({ block, update }: Props) {
  const items = block.items ?? [];
  const setItem = (index: number, patch: Partial<CmsPageBlockItem>) => update({ items: items.map((item, i) => (i === index ? { ...item, ...patch } : item)) });
  const removeItem = (index: number) => update({ items: items.filter((_, i) => i !== index) });
  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    update({ items: next });
  };
  const itemTools = (index: number) => (
    <div className="builder-item-tools">
      <button type="button" aria-label="Move up" disabled={index === 0} onClick={() => moveItem(index, -1)}>↑</button>
      <button type="button" aria-label="Move down" disabled={index === items.length - 1} onClick={() => moveItem(index, 1)}>↓</button>
      <button type="button" aria-label="Remove" onClick={() => removeItem(index)}>×</button>
    </div>
  );

  if (block.type === "gallery") {
    return (
      <div className="builder-faq-fields">
        <span>Photos ({items.length})</span>
        {items.map((item, index) => (
          <div key={`${block.id}-g-${index}`} className="builder-item-card">
            {itemTools(index)}
            <CmsMediaField label={`Photo ${index + 1}`} kind="image" value={item.image} onChange={(image) => setItem(index, { image })} />
            <label>Caption (optional)<input value={item.title ?? ""} onChange={(e) => setItem(index, { title: e.target.value })} /></label>
            <label>Describe the photo for screen readers<input value={item.imageAlt ?? ""} onChange={(e) => setItem(index, { imageAlt: e.target.value })} /></label>
          </div>
        ))}
        <button type="button" className="admin-secondary" onClick={() => update({ items: [...items, {}] })}>+ Add a photo</button>
      </div>
    );
  }

  if (block.type === "logos") {
    return (
      <div className="builder-faq-fields">
        <span>Logos ({items.length})</span>
        {items.map((item, index) => (
          <div key={`${block.id}-l-${index}`} className="builder-item-card">
            {itemTools(index)}
            <label>Organisation name<input value={item.title ?? ""} onChange={(e) => setItem(index, { title: e.target.value })} /></label>
            <CmsMediaField label="Logo" kind="image" value={item.image} onChange={(image) => setItem(index, { image })} helpText="Transparent PNG or SVG works best. Without a logo, the name is shown." />
            <label>Link (optional)<input value={item.href ?? ""} onChange={(e) => setItem(index, { href: e.target.value })} placeholder="https://" /></label>
          </div>
        ))}
        <button type="button" className="admin-secondary" onClick={() => update({ items: [...items, { title: "" }] })}>+ Add a logo</button>
      </div>
    );
  }

  if (block.type === "steps") {
    return (
      <>
        <div className="builder-faq-fields">
          <span>Steps ({items.length})</span>
          {items.map((item, index) => (
            <div key={`${block.id}-s-${index}`} className="builder-item-card">
              {itemTools(index)}
              <label>Number or label<input value={item.label ?? ""} onChange={(e) => setItem(index, { label: e.target.value })} placeholder={String(index + 1).padStart(2, "0")} /></label>
              <label>Step title<input value={item.title ?? ""} onChange={(e) => setItem(index, { title: e.target.value })} /></label>
              <label>What happens<textarea rows={3} value={item.body ?? ""} onChange={(e) => setItem(index, { body: e.target.value })} /></label>
            </div>
          ))}
          <button type="button" className="admin-secondary" onClick={() => update({ items: [...items, { title: "A new step", body: "" }] })}>+ Add a step</button>
        </div>
        <div className="builder-link-fields">
          <label>Button label (optional)<input value={block.linkLabel ?? ""} onChange={(e) => update({ linkLabel: e.target.value })} /></label>
          <label>Button link<input value={block.linkUrl ?? ""} onChange={(e) => update({ linkUrl: e.target.value })} placeholder="/start-a-project" /></label>
        </div>
      </>
    );
  }

  if (block.type === "embed") {
    const ok = !!block.linkUrl && !!embedSrc(block.linkUrl);
    return (
      <label>
        Link to embed
        <input value={block.linkUrl ?? ""} onChange={(e) => update({ linkUrl: e.target.value })} placeholder="https://www.youtube.com/watch?v=…" />
        <small className={ok || !block.linkUrl ? "editor-note" : "editor-note editor-warning"}>{block.linkUrl && !ok ? "This link can't be embedded. " : ""}{EMBED_HELP}</small>
      </label>
    );
  }

  if (block.type === "contact") {
    return (
      <label>
        Which form
        <select value={block.linkLabel || "project"} onChange={(e) => update({ linkLabel: e.target.value })}>
          <option value="project">Start a project (enquiry)</option>
          <option value="partnership">Partnership or sponsorship</option>
          <option value="collaborator">Work with us (collaborators)</option>
        </select>
        <small className="editor-note">Uses the same form, questions and notifications as the matching page. Edit the questions under Forms.</small>
      </label>
    );
  }

  return null;
}

export const EXTRA_BLOCK_DEFAULTS: Record<"gallery" | "logos" | "steps" | "embed" | "contact", Partial<CmsPageBlock>> = {
  gallery: { eyebrow: "Gallery", title: "Moments from the room.", items: [{}, {}, {}] },
  logos: { eyebrow: "Trusted by", title: "Organisations we work with.", items: [{ title: "Partner name" }] },
  steps: { eyebrow: "How it works", title: "From first call to close-out.", items: [{ title: "Discovery", body: "We learn what you need and why." }, { title: "Design", body: "We shape the programme, venue and guest journey." }, { title: "Delivery", body: "We run the day, end to end." }, { title: "Close-out", body: "Report, thanks and lessons learned." }] },
  embed: { eyebrow: "Watch", title: "See it for yourself.", linkUrl: "" },
  contact: { eyebrow: "Get in touch", title: "Tell us about your gathering.", linkLabel: "project" },
};

/** Menu link options: open in a new tab, highlight as a button, and dropdown links. */
export function NavItemExtras({ item, onChange }: { item: CmsNavigationItem; onChange: (patch: Partial<CmsNavigationItem>) => void }) {
  const children = item.children ?? [];
  const setChild = (index: number, patch: Partial<NonNullable<CmsNavigationItem["children"]>[number]>) => onChange({ children: children.map((child, i) => (i === index ? { ...child, ...patch } : child)) });
  return (
    <div className="nav-item-extras">
      <label className="nav-check"><input type="checkbox" checked={!!item.newTab} onChange={(e) => onChange({ newTab: e.target.checked || undefined })} /> Open in a new tab</label>
      <label className="nav-check"><input type="checkbox" checked={!!item.highlight} onChange={(e) => onChange({ highlight: e.target.checked || undefined })} /> Highlight as a button</label>
      <div className="nav-children">
        {children.map((child, index) => (
          <div className="nav-child" key={`child-${index}`}>
            <input aria-label="Dropdown link label" value={child.label} onChange={(e) => setChild(index, { label: e.target.value })} placeholder="Label" />
            <input aria-label="Dropdown link URL" value={child.href} onChange={(e) => setChild(index, { href: e.target.value })} placeholder="/pages/your-page" />
            <label className="nav-check"><input type="checkbox" checked={!!child.newTab} onChange={(e) => setChild(index, { newTab: e.target.checked || undefined })} /> New tab</label>
            <button type="button" aria-label="Remove dropdown link" onClick={() => onChange({ children: children.filter((_, i) => i !== index) })}>×</button>
          </div>
        ))}
        <button type="button" className="nav-add-child" onClick={() => onChange({ children: [...children, { label: "", href: "" }] })}>+ Add a dropdown link</button>
      </div>
    </div>
  );
}
