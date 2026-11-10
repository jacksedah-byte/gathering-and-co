"use client";

import { useId, useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { CMS_MEDIA_REFERENCE_PREFIX, CONVEX_MEDIA_REFERENCE_PREFIX, saveCmsMedia, useCmsMediaUrl } from "./cms-media";
import { isConvexConfigured } from "./cms-runtime-provider";
import { MEDIA_RULES, checkFile, formatSize, uploadMedia, type MediaKind } from "./admin/upload";

type CmsMediaFieldProps = {
  label: string;
  value?: string;
  kind: MediaKind;
  onChange: (value: string) => void;
  helpText?: string;
  /** Show a box for pasting an external URL as well as uploading. */
  showUrl?: boolean;
  required?: boolean;
  disabled?: boolean;
};

export default function CmsMediaField({ label, value = "", kind, onChange, helpText, showUrl = false, required, disabled }: CmsMediaFieldProps) {
  const inputId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [picking, setPicking] = useState(false);
  const generateUploadUrl = useMutation(api.cms.generateMediaUploadUrl);
  const registerMediaAsset = useMutation(api.cms.registerMediaAsset);
  const resolvedSource = useCmsMediaUrl(value);
  const isUploadedFile = value.startsWith(CMS_MEDIA_REFERENCE_PREFIX) || value.startsWith(CONVEX_MEDIA_REFERENCE_PREFIX);
  const rules = MEDIA_RULES[kind];

  const handleUpload = async (file?: File) => {
    if (!file || disabled) return;
    setError("");
    setNote("");
    const problem = checkFile(file, kind);
    if (problem) {
      setError(problem);
      if (fileInput.current) fileInput.current.value = "";
      return;
    }
    setUploading(true);
    try {
      if (isConvexConfigured) {
        const uploaded = await uploadMedia(file, kind, { generateUploadUrl, registerMediaAsset });
        if (uploaded.saved > 0) setNote(`Optimised for the web: ${formatSize(uploaded.file.size)} (saved ${formatSize(uploaded.saved)}).`);
        onChange(uploaded.reference);
      } else {
        onChange(await saveCmsMedia(file));
      }
    } catch (uploadError) {
      setError(uploadError instanceof Error && uploadError.message ? uploadError.message : "Upload failed. Check your connection and try again.");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  return <div className={`cms-media-field cms-media-${kind}${dragging ? " cms-media-dragging" : ""}`}
    onDragOver={(event) => { if (disabled) return; event.preventDefault(); setDragging(true); }}
    onDragLeave={() => setDragging(false)}
    onDrop={(event) => { event.preventDefault(); setDragging(false); void handleUpload(event.dataTransfer.files?.[0]); }}
  >
    <span className="cms-media-label" id={`${inputId}-label`}>{label}{required && <span className="cms-required" aria-hidden="true"> *</span>}</span>
    <div className="cms-media-body">
      <div className="cms-media-thumb" aria-hidden={!resolvedSource}>
        {resolvedSource && kind === "image" ? <span role="img" aria-label={`${label} preview`} style={{ backgroundImage: `url("${resolvedSource}")` }} />
          : resolvedSource && kind === "video" ? <video src={resolvedSource} preload="metadata" muted />
          : value ? <span className="cms-media-doc">{kind === "document" ? "PDF" : "▶"}</span>
          : <span className="cms-media-placeholder">{kind === "image" ? "▧" : kind === "video" ? "▶" : "⇩"}</span>}
      </div>
      <div className="cms-media-controls">
        <div className="cms-media-actions">
          <button type="button" className="cms-button cms-button-secondary cms-button-sm" onClick={() => fileInput.current?.click()} disabled={uploading || disabled} aria-describedby={`${inputId}-label`}>
            {uploading ? <><span className="cms-spinner" aria-hidden="true" />Uploading…</> : value ? "Replace" : "Upload"}
          </button>
          {isConvexConfigured && <button type="button" className="cms-button cms-button-ghost cms-button-sm" onClick={() => setPicking(true)} disabled={disabled}>Choose from library</button>}
          {value && <button type="button" className="cms-button cms-button-ghost cms-button-sm cms-danger-text" onClick={() => { onChange(""); setError(""); setNote(""); }} disabled={disabled}>Remove</button>}
          {value && resolvedSource && kind !== "image" && <a className="cms-button cms-button-ghost cms-button-sm" href={resolvedSource} target="_blank" rel="noopener noreferrer">Open ↗</a>}
        </div>
        <small className="cms-media-limit">{rules.types} · up to {rules.label}{kind === "image" ? " · large photos are resized automatically" : ""} · or drop a file here</small>
        {showUrl && <input className="cms-media-url" type="url" aria-label={`${label} URL`} value={isUploadedFile ? "" : value} onChange={(event) => onChange(event.target.value)} placeholder="…or paste a link" disabled={disabled} />}
      </div>
    </div>
    <input ref={fileInput} type="file" accept={rules.accept} hidden onChange={(event) => void handleUpload(event.target.files?.[0])} />
    {helpText && <small className="cms-media-help">{helpText}</small>}
    {note && <small className="cms-media-note" role="status">{note}</small>}
    {error && <p className="cms-field-error" role="alert">{error}</p>}
    {picking && <MediaPicker kind={kind} onClose={() => setPicking(false)} onPick={(reference) => { onChange(reference); setPicking(false); }} />}
  </div>;
}

type Asset = { _id: string; storageId: string; name: string; kind: MediaKind; url: string; altText?: string; size: number; folder?: string };

export function MediaPicker({ kind, onClose, onPick, multiple, onPickMany }: { kind: MediaKind; onClose: () => void; onPick: (reference: string, asset: Asset) => void; multiple?: boolean; onPickMany?: (assets: Asset[]) => void }) {
  const assets = useQuery(api.cms.listMediaAssets, {}) as Asset[] | undefined;
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const visible = useMemo(() => (assets ?? [])
    .filter((asset) => asset.kind === kind)
    .filter((asset) => `${asset.name} ${asset.altText ?? ""} ${asset.folder ?? ""}`.toLowerCase().includes(query.trim().toLowerCase())), [assets, kind, query]);

  return <dialog
    ref={(element) => { dialogRef.current = element; if (element && !element.open) element.showModal(); }}
    className="cms-drawer cms-drawer-wide"
    aria-label="Choose from the media library"
    onCancel={(event) => { event.preventDefault(); onClose(); }}
    onClick={(event) => { if (event.target === dialogRef.current) onClose(); }}
  >
    <div className="cms-drawer-inner">
      <header className="cms-drawer-head"><h2>Choose {kind === "document" ? "a document" : `${multiple ? "" : "an "}${kind}${multiple ? "s" : ""}`}</h2><button type="button" className="cms-icon-button" aria-label="Close" onClick={onClose}>×</button></header>
      <div className="cms-drawer-body">
        <div className="cms-search"><span aria-hidden="true">⌕</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name, alt text or folder" aria-label="Search media" autoFocus /></div>
        {assets === undefined ? <p className="cms-quiet">Loading library…</p> : visible.length === 0 ? <p className="cms-quiet">Nothing here yet. Upload a file instead.</p> : <div className="cms-picker-grid">
          {visible.map((asset) => {
            const reference = `convex-media:${asset.storageId}`;
            const isSelected = selected.includes(reference);
            return <button type="button" key={asset._id} className={`cms-picker-item${isSelected ? " cms-picker-selected" : ""}`} aria-pressed={multiple ? isSelected : undefined} onClick={() => {
              if (!multiple) return onPick(reference, asset);
              setSelected((current) => current.includes(reference) ? current.filter((item) => item !== reference) : [...current, reference]);
            }}>
              {asset.kind === "image" ? <span className="cms-picker-thumb" style={{ backgroundImage: `url("${asset.url}")` }} /> : <span className="cms-picker-thumb cms-picker-file">{asset.kind === "video" ? "▶" : "⇩"}</span>}
              <span className="cms-picker-name">{asset.name}</span>
              {asset.kind === "image" && !asset.altText && <span className="cms-picker-warning">No alt text</span>}
            </button>;
          })}
        </div>}
      </div>
      {multiple && <footer className="cms-drawer-foot">
        <span className="cms-quiet">{selected.length} selected</span>
        <button type="button" className="cms-button cms-button-primary cms-button-md" disabled={!selected.length} onClick={() => onPickMany?.((assets ?? []).filter((asset) => selected.includes(`convex-media:${asset.storageId}`)))}>Add {selected.length || ""} {selected.length === 1 ? "photo" : "photos"}</button>
      </footer>}
    </div>
  </dialog>;
}
