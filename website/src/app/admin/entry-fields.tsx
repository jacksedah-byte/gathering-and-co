"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { FieldDef } from "../../../convex/collections";
import CmsMediaField, { MediaPicker } from "../cms-media-field";
import { useCmsMediaUrl } from "../cms-media";
import { FieldShell, StatusPill, fromLocalInput, toLocalInput } from "./cms-ui";
import { checkFile, uploadMedia } from "./upload";
import { Md, RichText } from "../cms-render";

export type EntryData = Record<string, unknown>;
type Change = (value: unknown) => void;

const str = (value: unknown) => (typeof value === "string" ? value : value === undefined || value === null ? "" : String(value));
const arr = <T,>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);

/** One collection field, rendered with the right control for its type. */
export function EntryField({ field, value, onChange, disabled, error }: { field: FieldDef; value: unknown; onChange: Change; disabled?: boolean; error?: string }) {
  const common = { label: field.label, help: field.help, required: field.required, error, half: field.half };
  /** Wording shown on the website can carry bold, italic and links; search fields and addresses cannot. */
  const formatted = (field.type === "text" || field.type === "textarea") && field.group !== "SEO" && !/^(slug|location|seo)/.test(field.key);
  switch (field.type) {
    case "text":
    case "url":
    case "email":
      return <FieldShell {...common} counter={field.max ? { value: str(value).length, max: field.max } : undefined}>
        {(id, describedBy) => <>
          {formatted && <FormatBar id={id} label={field.label} value={str(value)} onChange={onChange} disabled={disabled} />}
          <input id={id} aria-describedby={describedBy} type={field.type === "text" ? "text" : field.type} inputMode={field.type === "url" ? "url" : field.type === "email" ? "email" : undefined}
            value={str(value)} maxLength={field.max ? field.max + 20 : undefined} placeholder={field.placeholder ?? (field.type === "url" ? "https://" : undefined)} disabled={disabled}
            onChange={(event) => onChange(event.target.value)} />
          {formatted && <FormatPreview value={str(value)} />}
        </>}
      </FieldShell>;
    case "textarea":
      return <FieldShell {...common} counter={field.max ? { value: str(value).length, max: field.max } : undefined}>
        {(id, describedBy) => <>
          {formatted && <FormatBar id={id} label={field.label} value={str(value)} onChange={onChange} disabled={disabled} />}
          <textarea id={id} aria-describedby={describedBy} rows={field.max && field.max <= 300 ? 3 : 5} value={str(value)} placeholder={field.placeholder} disabled={disabled} onChange={(event) => onChange(event.target.value)} />
          {formatted && <FormatPreview value={str(value)} />}
        </>}
      </FieldShell>;
    case "richtext":
      return <RichTextField field={field} value={str(value)} onChange={onChange} disabled={disabled} error={error} />;
    case "number":
      return <FieldShell {...common}>
        {(id, describedBy) => <input id={id} aria-describedby={describedBy} type="number" inputMode="numeric" min={0} value={value === undefined || value === null ? "" : String(value)} disabled={disabled}
          onChange={(event) => onChange(event.target.value === "" ? undefined : Number(event.target.value))} />}
      </FieldShell>;
    case "date":
      return <FieldShell {...common}>
        {(id, describedBy) => <input id={id} aria-describedby={describedBy} type="date" value={str(value).slice(0, 10)} disabled={disabled} onChange={(event) => onChange(event.target.value)} />}
      </FieldShell>;
    case "datetime":
      return <FieldShell {...common} help={field.help ?? "Nairobi time (EAT)."}>
        {(id, describedBy) => <input id={id} aria-describedby={describedBy} type="datetime-local" value={typeof value === "number" ? toLocalInput(value) : ""} disabled={disabled} onChange={(event) => onChange(fromLocalInput(event.target.value))} />}
      </FieldShell>;
    case "select":
      return <FieldShell {...common}>
        {(id, describedBy) => <select id={id} aria-describedby={describedBy} value={str(value)} disabled={disabled} onChange={(event) => onChange(event.target.value || undefined)}>
          <option value="">Choose…</option>
          {(field.options ?? []).map((option) => <option key={option} value={option}>{option}</option>)}
        </select>}
      </FieldShell>;
    case "boolean":
      return <div className={`cms-field cms-check-field${field.half ? " cms-field-half" : ""}${error ? " cms-field-invalid" : ""}`}>
        <label><input type="checkbox" checked={value === true} disabled={disabled} onChange={(event) => onChange(event.target.checked)} /><span><b>{field.label}{field.required && <span className="cms-required" aria-hidden="true"> *</span>}</b>{field.help && <small>{field.help}</small>}</span></label>
        {error && <p className="cms-field-error" role="alert">{error}</p>}
      </div>;
    case "tags":
      return <TagsField field={field} value={arr<string>(value)} onChange={onChange} disabled={disabled} error={error} />;
    case "list":
      return <ListField field={field} value={arr<string>(value)} onChange={onChange} disabled={disabled} error={error} />;
    case "image":
      return <div className={`cms-field${field.half ? " cms-field-half" : ""}`}><CmsMediaField label={field.label} kind="image" value={str(value)} onChange={(next) => onChange(next || undefined)} helpText={field.help} required={field.required} disabled={disabled} />{error && <p className="cms-field-error">{error}</p>}</div>;
    case "file":
      return <div className={`cms-field${field.half ? " cms-field-half" : ""}`}><CmsMediaField label={field.label} kind="document" value={str(value)} onChange={(next) => onChange(next || undefined)} helpText={field.help} required={field.required} disabled={disabled} />{error && <p className="cms-field-error">{error}</p>}</div>;
    case "gallery":
      return <GalleryField field={field} value={arr<GalleryPhoto>(value)} onChange={onChange} disabled={disabled} error={error} />;
    case "reference":
      return <ReferenceField field={field} value={str(value)} onChange={onChange} disabled={disabled} error={error} />;
    case "references":
      return <ReferencesField field={field} value={arr<string>(value)} onChange={onChange} disabled={disabled} error={error} />;
    case "repeater":
      return <RepeaterField field={field} value={arr<EntryData>(value)} onChange={onChange} disabled={disabled} error={error} />;
    default:
      return null;
  }
}

function FieldFrame({ field, error, children, action }: { field: FieldDef; error?: string; children: ReactNode; action?: ReactNode }) {
  const id = useId();
  return <fieldset className={`cms-field cms-fieldset${field.half ? " cms-field-half" : ""}${error ? " cms-field-invalid" : ""}`} aria-describedby={field.help ? `${id}-help` : undefined}>
    <legend>{field.label}{field.required && <span className="cms-required" aria-hidden="true"> *</span>}{action}</legend>
    {field.help && <small id={`${id}-help`} className="cms-fieldset-help">{field.help}</small>}
    {children}
    {error && <p className="cms-field-error" role="alert">{error}</p>}
  </fieldset>;
}

/**
 * Wraps the selected words in a mark, or takes the mark off when the selection already has it.
 * Spaces selected at either end stay outside the mark, so the website never shows a stray asterisk.
 */
export function applyMark(value: string, start: number, end: number, before: string, after = before) {
  let from = start;
  let to = end;
  while (from < to && /\s/.test(value[from])) from += 1;
  while (to > from && /\s/.test(value[to - 1])) to -= 1;
  const selected = value.slice(from, to);
  // Already marked just outside the selection: remove the mark.
  if (selected && value.slice(from - before.length, from) === before && value.slice(to, to + after.length) === after) {
    const next = value.slice(0, from - before.length) + selected + value.slice(to + after.length);
    return { value: next, start: from - before.length, end: to - before.length };
  }
  // Marked inside the selection: remove the mark.
  if (selected.length > before.length + after.length && selected.startsWith(before) && selected.endsWith(after)) {
    const inner = selected.slice(before.length, selected.length - after.length);
    return { value: value.slice(0, from) + inner + value.slice(to), start: from, end: from + inner.length };
  }
  const words = selected || "text";
  return { value: value.slice(0, from) + before + words + after + value.slice(to), start: from + before.length, end: from + before.length + words.length };
}

const MARK_BUTTONS: { label: ReactNode; title: string; before: string; after?: string }[] = [
  { label: <b>B</b>, title: "Bold: select words, then press. Press again to remove.", before: "**" },
  { label: <i>I</i>, title: "Italic: select words, then press. Press again to remove.", before: "*" },
  { label: <span style={{ fontWeight: 700 }}>A<sup>+</sup></span>, title: "Larger: makes the selected key words bigger. Press again to remove.", before: "^^" },
  { label: <span style={{ fontWeight: 800 }}>A<sup>++</sup></span>, title: "Largest: makes the selected key words much bigger.", before: "^^^" },
  { label: <span style={{ background: "#33cc7a55", padding: "0 3px" }}>H</span>, title: "Highlight the selected words in brand green.", before: "==" },
  { label: "↗", title: "Link: select words, then press and replace https:// with the address.", before: "[", after: "](https://)" },
];

/** Bold, italic, larger, highlight and link buttons for a text field, with a live preview of how the website shows it. */
export function FormatBar({ id, label, value, onChange, disabled }: { id: string; label: string; value: string; onChange: Change; disabled?: boolean }) {
  const wrap = (before: string, after = before) => {
    const element = document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null;
    if (!element) return;
    const result = applyMark(value, element.selectionStart ?? value.length, element.selectionEnd ?? value.length, before, after);
    onChange(result.value);
    requestAnimationFrame(() => { element.focus(); element.setSelectionRange(result.start, result.end); });
  };
  return <div className="cms-format-bar" role="toolbar" aria-label={`${label} formatting`}>
    {MARK_BUTTONS.map((button) => <button key={button.title} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => wrap(button.before, button.after)} disabled={disabled} title={button.title} aria-label={button.title.split(":")[0]}>{button.label}</button>)}
  </div>;
}

/** How the website will show this wording, under the field, whenever it has formatting. */
export function FormatPreview({ value }: { value: string }) {
  if (!/\*|\^\^|==|\[[^\]]+\]\(/.test(value)) return null;
  return <div className="cms-format-preview" aria-live="polite"><small>On the website:</small> <span><Md text={value} /></span></div>;
}

function RichTextField({ field, value, onChange, disabled, error }: { field: FieldDef; value: string; onChange: Change; disabled?: boolean; error?: string }) {
  const [preview, setPreview] = useState(false);
  const id = useId();
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;
  const linePrefix = (prefix: string) => {
    const element = document.getElementById(id) as HTMLTextAreaElement | null;
    if (!element) return;
    const start = value.lastIndexOf("\n", element.selectionStart - 1) + 1;
    onChange(value.startsWith(prefix, start) ? value.slice(0, start) + value.slice(start + prefix.length) : value.slice(0, start) + prefix + value.slice(start));
    requestAnimationFrame(() => element.focus());
  };
  return <div className={`cms-field cms-rte${error ? " cms-field-invalid" : ""}`}>
    <div className="cms-rte-head">
      <label htmlFor={id}>{field.label}{field.required && <span className="cms-required" aria-hidden="true"> *</span>}</label>
      <div className="cms-rte-tools" role="toolbar" aria-label={`${field.label} formatting`}>
        <button type="button" onClick={() => linePrefix("## ")} disabled={disabled || preview} title="Heading">H</button>
        <button type="button" onClick={() => linePrefix("- ")} disabled={disabled || preview} title="Bullet">•</button>
        <button type="button" onClick={() => linePrefix("> ")} disabled={disabled || preview} title="Quote">❝</button>
        <button type="button" className={preview ? "cms-rte-on" : ""} aria-pressed={preview} onClick={() => setPreview((value) => !value)}>Preview</button>
      </div>
    </div>
    {!preview && <FormatBar id={id} label={field.label} value={value} onChange={onChange} disabled={disabled} />}
    {preview ? <div className="cms-rte-preview"><RichText text={value} /></div>
      : <textarea id={id} rows={12} value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)} aria-describedby={`${id}-help`} />}
    <div className="cms-field-meta"><small id={`${id}-help`}>{field.help ?? "Blank line between paragraphs · ## heading · - bullet · select words and use B, I, A+ or H"}</small><small className="cms-counter">{words} words · {Math.max(1, Math.round(words / 220))} min read</small></div>
    {error && <p className="cms-field-error" role="alert">{error}</p>}
  </div>;
}

function TagsField({ field, value, onChange, disabled, error }: { field: FieldDef; value: string[]; onChange: Change; disabled?: boolean; error?: string }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const tags = draft.split(",").map((tag) => tag.trim()).filter(Boolean);
    if (!tags.length) return;
    onChange([...new Set([...value, ...tags])]);
    setDraft("");
  };
  return <FieldFrame field={field} error={error}>
    <div className="cms-taglist">
      {value.map((tag) => <span className="cms-tag" key={tag}>{tag}{!disabled && <button type="button" aria-label={`Remove ${tag}`} onClick={() => onChange(value.filter((item) => item !== tag))}>×</button>}</span>)}
      <input value={draft} disabled={disabled} placeholder={value.length ? "Add another…" : "Type and press Enter"} aria-label={`Add to ${field.label}`}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => { if (event.key === "Enter" || event.key === ",") { event.preventDefault(); add(); } if (event.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1)); }}
        onBlur={add} />
    </div>
  </FieldFrame>;
}

function ListField({ field, value, onChange, disabled, error }: { field: FieldDef; value: string[]; onChange: Change; disabled?: boolean; error?: string }) {
  const rows = value.length ? value : [""];
  const set = (index: number, next: string) => onChange(rows.map((row, i) => (i === index ? next : row)));
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= rows.length) return;
    const copy = [...rows];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    onChange(copy);
  };
  return <FieldFrame field={{ ...field, help: field.help?.replace("One responsibility per line.", "").replace("One capability per line.", "").replace("One benefit per line.", "") || undefined }} error={error}>
    <ol className="cms-list-rows">
      {rows.map((row, index) => <li key={index}>
        <span className="cms-list-index" aria-hidden="true">{index + 1}</span>
        <input value={row} disabled={disabled} aria-label={`${field.label} item ${index + 1}`} onChange={(event) => set(index, event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); onChange([...rows.slice(0, index + 1), "", ...rows.slice(index + 1)]); requestAnimationFrame(() => (event.currentTarget.closest("ol")?.querySelectorAll("input")[index + 1] as HTMLInputElement | undefined)?.focus()); } }} />
        <div className="cms-row-tools">
          <button type="button" aria-label="Move up" disabled={disabled || index === 0} onClick={() => move(index, -1)}>↑</button>
          <button type="button" aria-label="Move down" disabled={disabled || index === rows.length - 1} onClick={() => move(index, 1)}>↓</button>
          <button type="button" aria-label={`Remove item ${index + 1}`} disabled={disabled} onClick={() => onChange(rows.filter((_, i) => i !== index))}>×</button>
        </div>
      </li>)}
    </ol>
    <button type="button" className="cms-add-row" disabled={disabled} onClick={() => onChange([...rows, ""])}>+ Add item</button>
  </FieldFrame>;
}

type GalleryPhoto = { image: string; caption?: string; credit?: string; alt?: string };

function GalleryField({ field, value, onChange, disabled, error }: { field: FieldDef; value: GalleryPhoto[]; onChange: Change; disabled?: boolean; error?: string }) {
  const [picking, setPicking] = useState(false);
  const update = (index: number, patch: Partial<GalleryPhoto>) => onChange(value.map((photo, i) => (i === index ? { ...photo, ...patch } : photo)));
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const copy = [...value];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    onChange(copy);
  };
  return <FieldFrame field={field} error={error} action={<span className="cms-legend-count">{value.length} {value.length === 1 ? "photo" : "photos"}</span>}>
    <div className="cms-photo-grid">
      {value.map((photo, index) => <GalleryTile key={`${photo.image}-${index}`} photo={photo} index={index} count={value.length} disabled={disabled}
        onChange={(patch) => update(index, patch)} onMove={(direction) => move(index, direction)} onRemove={() => onChange(value.filter((_, i) => i !== index))} />)}
    </div>
    <MultiPhotoUpload disabled={disabled} folder={field.label} onAdd={(images) => onChange([...value, ...images.map((image) => ({ image }))])} onLibrary={() => setPicking(true)} />
    {picking && <MediaPicker kind="image" multiple onClose={() => setPicking(false)} onPick={() => undefined}
      onPickMany={(assets) => { onChange([...value, ...assets.map((asset) => ({ image: `convex-media:${asset.storageId}`, alt: asset.altText || undefined }))]); setPicking(false); }} />}
  </FieldFrame>;
}

/** Upload many photos at once: pick or drop them, they upload one after another. */
function MultiPhotoUpload({ disabled, folder, onAdd, onLibrary }: { disabled?: boolean; folder?: string; onAdd: (references: string[]) => void; onLibrary: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const generateUploadUrl = useMutation(api.cms.generateMediaUploadUrl);
  const registerMediaAsset = useMutation(api.cms.registerMediaAsset);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);

  const run = async (list: FileList | null | undefined) => {
    const files = Array.from(list ?? []);
    if (!files.length || disabled) return;
    setProblems([]);
    const bad: string[] = [];
    const ok = files.filter((file) => {
      const problem = checkFile(file, "image");
      if (problem) bad.push(`${file.name}: ${problem}`);
      return !problem;
    });
    setProgress({ done: 0, total: ok.length });
    for (const file of ok) {
      try {
        const uploaded = await uploadMedia(file, "image", { generateUploadUrl, registerMediaAsset }, { folder });
        onAdd([uploaded.reference]);
      } catch (error) {
        bad.push(`${file.name}: ${error instanceof Error ? error.message : "upload failed"}`);
      }
      setProgress((current) => current && { ...current, done: current.done + 1 });
    }
    setProgress(null);
    setProblems(bad);
    if (input.current) input.current.value = "";
  };

  return <div className={`cms-multi-upload${dragging ? " cms-media-dragging" : ""}`}
    onDragOver={(event) => { if (disabled) return; event.preventDefault(); setDragging(true); }}
    onDragLeave={() => setDragging(false)}
    onDrop={(event) => { event.preventDefault(); setDragging(false); void run(event.dataTransfer.files); }}>
    <div className="cms-multi-upload-row">
      <button type="button" className="cms-button cms-button-primary cms-button-md" disabled={disabled || Boolean(progress)} onClick={() => input.current?.click()}>
        {progress ? <><span className="cms-spinner" aria-hidden="true" />Uploading {progress.done + 1} of {progress.total}…</> : "Upload photos"}
      </button>
      <button type="button" className="cms-button cms-button-ghost cms-button-sm" onClick={onLibrary} disabled={disabled}>Choose from the library</button>
    </div>
    <small className="cms-media-limit">Select or drop as many photos as you like · JPEG, PNG, WebP or GIF · large photos are resized automatically</small>
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden onChange={(event) => void run(event.target.files)} />
    {problems.length > 0 && <div className="cms-field-error" role="alert">{problems.map((problem) => <p key={problem}>{problem}</p>)}</div>}
  </div>;
}

function GalleryTile({ photo, index, count, disabled, onChange, onMove, onRemove }: { photo: GalleryPhoto; index: number; count: number; disabled?: boolean; onChange: (patch: Partial<GalleryPhoto>) => void; onMove: (direction: -1 | 1) => void; onRemove: () => void }) {
  const url = useCmsMediaUrl(photo.image);
  return <div className="cms-photo-tile">
    <span className="cms-photo-thumb" style={url ? { backgroundImage: `url("${url}")` } : undefined}><i>{index + 1}</i></span>
    <input value={photo.alt ?? ""} disabled={disabled} placeholder="Describe the photo (alt text)" aria-label={`Photo ${index + 1} description`} onChange={(event) => onChange({ alt: event.target.value })} />
    <input value={photo.caption ?? ""} disabled={disabled} placeholder="Caption (optional)" aria-label={`Photo ${index + 1} caption`} onChange={(event) => onChange({ caption: event.target.value })} />
    <input value={photo.credit ?? ""} disabled={disabled} placeholder="Photo credit (optional)" aria-label={`Photo ${index + 1} credit`} onChange={(event) => onChange({ credit: event.target.value })} />
    <div className="cms-row-tools">
      <button type="button" aria-label="Move earlier" disabled={disabled || index === 0} onClick={() => onMove(-1)}>←</button>
      <button type="button" aria-label="Move later" disabled={disabled || index === count - 1} onClick={() => onMove(1)}>→</button>
      <button type="button" aria-label={`Remove photo ${index + 1}`} disabled={disabled} onClick={onRemove}>×</button>
    </div>
  </div>;
}

function useOptions(collection?: string) {
  return useQuery(api.content.referenceOptions, collection ? { collection } : "skip") as { id: string; title: string; status: string }[] | undefined;
}

function ReferenceField({ field, value, onChange, disabled, error }: { field: FieldDef; value: string; onChange: Change; disabled?: boolean; error?: string }) {
  const options = useOptions(field.collection);
  return <FieldShell label={field.label} help={field.help} required={field.required} half={field.half} error={error}>
    {(id, describedBy) => <select id={id} aria-describedby={describedBy} value={value} disabled={disabled || options === undefined} onChange={(event) => onChange(event.target.value || undefined)}>
      <option value="">{options === undefined ? "Loading…" : options.length ? "None" : "Nothing to choose yet"}</option>
      {(options ?? []).map((option) => <option key={option.id} value={option.id}>{option.title}{option.status !== "Published" ? ` (${option.status.toLowerCase()})` : ""}</option>)}
    </select>}
  </FieldShell>;
}

function ReferencesField({ field, value, onChange, disabled, error }: { field: FieldDef; value: string[]; onChange: Change; disabled?: boolean; error?: string }) {
  const options = useOptions(field.collection);
  const [adding, setAdding] = useState("");
  const byId = new Map((options ?? []).map((option) => [option.id, option]));
  const remaining = (options ?? []).filter((option) => !value.includes(option.id));
  return <FieldFrame field={field} error={error}>
    {value.length > 0 && <ol className="cms-ref-list">
      {value.map((id, index) => {
        const option = byId.get(id);
        return <li key={id}>
          <span>{option?.title ?? (options === undefined ? "Loading…" : "Removed item")}</span>
          {option && option.status !== "Published" && <StatusPill status={option.status} />}
          <div className="cms-row-tools">
            <button type="button" aria-label="Move up" disabled={disabled || index === 0} onClick={() => { const copy = [...value]; [copy[index - 1], copy[index]] = [copy[index], copy[index - 1]]; onChange(copy); }}>↑</button>
            <button type="button" aria-label="Move down" disabled={disabled || index === value.length - 1} onClick={() => { const copy = [...value]; [copy[index + 1], copy[index]] = [copy[index], copy[index + 1]]; onChange(copy); }}>↓</button>
            <button type="button" aria-label={`Remove ${option?.title ?? "item"}`} disabled={disabled} onClick={() => onChange(value.filter((item) => item !== id))}>×</button>
          </div>
        </li>;
      })}
    </ol>}
    <div className="cms-ref-add">
      <select aria-label={`Add to ${field.label}`} value={adding} disabled={disabled || !remaining.length} onChange={(event) => setAdding(event.target.value)}>
        <option value="">{options === undefined ? "Loading…" : remaining.length ? "Choose one to add…" : options.length ? "All added" : "Nothing to choose yet"}</option>
        {remaining.map((option) => <option key={option.id} value={option.id}>{option.title}{option.status !== "Published" ? ` (${option.status.toLowerCase()})` : ""}</option>)}
      </select>
      <button type="button" className="cms-button cms-button-secondary cms-button-sm" disabled={disabled || !adding} onClick={() => { onChange([...value, adding]); setAdding(""); }}>Add</button>
    </div>
  </FieldFrame>;
}

function RepeaterField({ field, value, onChange, disabled, error }: { field: FieldDef; value: EntryData[]; onChange: Change; disabled?: boolean; error?: string }) {
  const rows = value;
  const set = (index: number, key: string, next: unknown) => onChange(rows.map((row, i) => (i === index ? { ...row, [key]: next } : row)));
  return <FieldFrame field={field} error={error} action={<span className="cms-legend-count">{rows.length}</span>}>
    <ol className="cms-repeater">
      {rows.map((row, index) => <li key={index} className="cms-repeater-row">
        <div className="cms-repeater-head">
          <b>{String(row.title ?? row.label ?? row.platform ?? "") || `${field.label} ${index + 1}`}</b>
          <div className="cms-row-tools">
            <button type="button" aria-label="Move up" disabled={disabled || index === 0} onClick={() => { const copy = [...rows]; [copy[index - 1], copy[index]] = [copy[index], copy[index - 1]]; onChange(copy); }}>↑</button>
            <button type="button" aria-label="Move down" disabled={disabled || index === rows.length - 1} onClick={() => { const copy = [...rows]; [copy[index + 1], copy[index]] = [copy[index], copy[index + 1]]; onChange(copy); }}>↓</button>
            <button type="button" aria-label={`Remove row ${index + 1}`} disabled={disabled} onClick={() => onChange(rows.filter((_, i) => i !== index))}>×</button>
          </div>
        </div>
        <div className="cms-form-grid">
          {(field.fields ?? []).map((sub) => <EntryField key={sub.key} field={sub} value={row[sub.key]} disabled={disabled} onChange={(next) => set(index, sub.key, next)} />)}
        </div>
      </li>)}
    </ol>
    <button type="button" className="cms-add-row" disabled={disabled} onClick={() => onChange([...rows, {}])}>+ Add {field.label.toLowerCase().replace(/s$/, "")} row</button>
  </FieldFrame>;
}
