"use client";

import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Doc, Id } from "../../../convex/_generated/dataModel";
import { useCms } from "./cms-context";
import { Button, Card, Drawer, EmptyState, Notice, PageHeader, SearchInput, Skeleton, Tabs, TextField, copyText, dateTime, errorMessage, useUi } from "./cms-ui";
import { MEDIA_RULES, formatSize, kindOf, checkFile, uploadMedia } from "./upload";

type Asset = Doc<"mediaAssets"> & { url: string };
type KindFilter = "all" | "image" | "video" | "document" | "noalt";

export default function MediaPanel() {
  const { canEdit } = useCms();
  const { toast } = useUi();
  const assets = useQuery(api.cms.listMediaAssets, {}) as Asset[] | undefined;
  const usage = useQuery(api.site.mediaUsage, {}) as Record<string, string[]> | undefined;
  const generateUploadUrl = useMutation(api.cms.generateMediaUploadUrl);
  const registerMediaAsset = useMutation(api.cms.registerMediaAsset);
  const [kind, setKind] = useState<KindFilter>("all");
  const [folder, setFolder] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Id<"mediaAssets"> | null>(null);
  const [uploads, setUploads] = useState<{ name: string; state: "uploading" | "done" | "error"; message?: string }[]>([]);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const editable = canEdit("media");

  const folders = useMemo(() => [...new Set((assets ?? []).map((asset) => asset.folder).filter((value): value is string => Boolean(value)))].sort(), [assets]);
  const visible = (assets ?? []).filter((asset) =>
    (kind === "all" || (kind === "noalt" ? asset.kind === "image" && !asset.altText : asset.kind === kind))
    && (!folder || asset.folder === folder)
    && `${asset.name} ${asset.altText ?? ""} ${asset.folder ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()));
  const missingAlt = (assets ?? []).filter((asset) => asset.kind === "image" && !asset.altText).length;
  const totalSize = (assets ?? []).reduce((sum, asset) => sum + asset.size, 0);
  const current = selected ? assets?.find((asset) => asset._id === selected) ?? null : null;

  const uploadFiles = async (files: FileList | File[]) => {
    const list = [...files];
    if (!list.length) return;
    setUploads(list.map((file) => ({ name: file.name, state: "uploading" })));
    let saved = 0, ok = 0;
    await Promise.all(list.map(async (file, index) => {
      const fileKind = kindOf(file);
      const problem = fileKind ? checkFile(file, fileKind) : "This kind of file isn't supported.";
      if (problem || !fileKind) {
        setUploads((current) => current.map((item, i) => (i === index ? { ...item, state: "error", message: problem ?? "" } : item)));
        return;
      }
      try {
        const result = await uploadMedia(file, fileKind, { generateUploadUrl, registerMediaAsset }, { folder: folder || undefined });
        saved += result.saved; ok += 1;
        setUploads((current) => current.map((item, i) => (i === index ? { ...item, state: "done" } : item)));
      } catch (error) {
        setUploads((current) => current.map((item, i) => (i === index ? { ...item, state: "error", message: errorMessage(error) } : item)));
      }
    }));
    if (ok) toast(`${ok} ${ok === 1 ? "file" : "files"} uploaded${saved ? ` · ${formatSize(saved)} saved by optimising` : ""}`);
    window.setTimeout(() => setUploads((current) => current.filter((item) => item.state === "error")), 2500);
    if (input.current) input.current.value = "";
  };

  return <div className="cms-page cms-page-wide">
    <PageHeader kicker="Resources" title="Media library" description="Every photo, video and document used on the website. Large photos are resized and compressed automatically when uploaded."
      actions={editable && <Button variant="primary" icon="↑" onClick={() => input.current?.click()}>Upload files</Button>} />
    <input ref={input} type="file" multiple hidden accept={[MEDIA_RULES.image.accept, MEDIA_RULES.video.accept, MEDIA_RULES.document.accept].join(",")} onChange={(event) => event.target.files && void uploadFiles(event.target.files)} />

    {missingAlt > 0 && <Notice tone="warning" title={`${missingAlt} ${missingAlt === 1 ? "image needs" : "images need"} a description.`} action={<Button size="sm" variant="ghost" onClick={() => setKind("noalt")}>Show them</Button>}>
      Descriptions (alt text) help people using screen readers and improve search results.
    </Notice>}

    {editable && <div className={`cms-dropzone${dragging ? " cms-dropzone-active" : ""}`}
      onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)}
      onDrop={(event) => { event.preventDefault(); setDragging(false); void uploadFiles(event.dataTransfer.files); }}>
      <span aria-hidden="true">↑</span>
      <p><b>Drop files here</b> or <button type="button" className="cms-link-button" onClick={() => input.current?.click()}>browse</button>{folder ? <> into <b>{folder}</b></> : null}</p>
      <small>Images up to {MEDIA_RULES.image.label} · videos up to {MEDIA_RULES.video.label} · PDFs and documents up to {MEDIA_RULES.document.label}</small>
      {uploads.length > 0 && <ul className="cms-upload-list" aria-live="polite">{uploads.map((item, index) => <li key={index} className={`cms-upload-${item.state}`}>
        {item.state === "uploading" ? <span className="cms-spinner" aria-hidden="true" /> : item.state === "done" ? "✓" : "!"} {item.name}{item.message ? ` — ${item.message}` : ""}
      </li>)}</ul>}
    </div>}

    <div className="cms-toolbar">
      <Tabs label="File type" value={kind} onChange={setKind} tabs={[
        { value: "all", label: "All", badge: assets?.length },
        { value: "image", label: "Images", badge: assets?.filter((asset) => asset.kind === "image").length },
        { value: "video", label: "Videos", badge: assets?.filter((asset) => asset.kind === "video").length },
        { value: "document", label: "Documents", badge: assets?.filter((asset) => asset.kind === "document").length },
        ...(missingAlt ? [{ value: "noalt" as const, label: "Missing description", badge: missingAlt }] : []),
      ]} />
      <div className="cms-toolbar-right">
        {folders.length > 0 && <select aria-label="Folder" value={folder} onChange={(event) => setFolder(event.target.value)}><option value="">All folders</option>{folders.map((name) => <option key={name}>{name}</option>)}</select>}
        <SearchInput value={query} onChange={setQuery} placeholder="Search files" label="Search media" />
      </div>
    </div>

    {assets === undefined ? <Card><Skeleton rows={6} /></Card> : assets.length === 0
      ? <Card><EmptyState icon="▧" title="No files yet">Upload photos from your gatherings, team portraits, partner logos and PDFs.</EmptyState></Card>
      : visible.length === 0 ? <Card><EmptyState icon="⌕" title="Nothing matches" /></Card>
      : <ul className="cms-media-grid">
        {visible.map((asset) => {
          const uses = usage?.[asset.storageId]?.length ?? 0;
          return <li key={asset._id}>
            <button type="button" className="cms-media-card" onClick={() => setSelected(asset._id)}>
              {asset.kind === "image" ? <span className="cms-media-card-img" style={{ backgroundImage: `url("${asset.url}")`, backgroundPosition: `${asset.focalX ?? 50}% ${asset.focalY ?? 50}%` }} />
                : <span className="cms-media-card-img cms-media-card-file">{asset.kind === "video" ? "▶" : asset.mimeType === "application/pdf" ? "PDF" : "DOC"}</span>}
              <span className="cms-media-card-meta">
                <b>{asset.name}</b>
                <small>{formatSize(asset.size)}{asset.width ? ` · ${asset.width}×${asset.height}` : ""}{usage ? ` · ${uses ? `used ${uses}×` : "unused"}` : ""}</small>
              </span>
              {asset.kind === "image" && !asset.altText && <span className="cms-media-flag">No description</span>}
            </button>
          </li>;
        })}
      </ul>}
    {assets && <p className="cms-hint">{assets.length} files · {formatSize(totalSize)} in total. Deleted files stay in the Bin for 30 days.</p>}

    <Drawer open={Boolean(current)} title={current?.name ?? ""} onClose={() => setSelected(null)} wide>
      {current && <AssetDetail key={current._id} asset={current} uses={usage?.[current.storageId] ?? []} folders={folders} onClose={() => setSelected(null)} />}
    </Drawer>
  </div>;
}

function AssetDetail({ asset, uses, folders, onClose }: { asset: Asset; uses: string[]; folders: string[]; onClose: () => void }) {
  const { canEdit } = useCms();
  const { toast, confirm } = useUi();
  const update = useMutation(api.cms.updateMediaAsset);
  const remove = useMutation(api.cms.deleteMediaAsset);
  const replace = useMutation(api.site.replaceMediaEverywhere);
  const generateUploadUrl = useMutation(api.cms.generateMediaUploadUrl);
  const registerMediaAsset = useMutation(api.cms.registerMediaAsset);
  const [name, setName] = useState(asset.name);
  const [alt, setAlt] = useState(asset.altText ?? "");
  const [folder, setFolder] = useState(asset.folder ?? "");
  const [focal, setFocal] = useState({ x: asset.focalX ?? 50, y: asset.focalY ?? 50 });
  const [busy, setBusy] = useState<string | null>(null);
  const replaceInput = useRef<HTMLInputElement>(null);
  const editable = canEdit("media");
  const dirty = name !== asset.name || alt !== (asset.altText ?? "") || folder !== (asset.folder ?? "") || focal.x !== (asset.focalX ?? 50) || focal.y !== (asset.focalY ?? 50);

  return <div className="cms-stack">
    {asset.kind === "image" ? <div className="cms-focal">
      <button type="button" className="cms-focal-image" disabled={!editable} aria-label="Click the most important part of the photo"
        onClick={(event) => { const rect = event.currentTarget.getBoundingClientRect(); setFocal({ x: Math.round(((event.clientX - rect.left) / rect.width) * 100), y: Math.round(((event.clientY - rect.top) / rect.height) * 100) }); }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset.url} alt={alt || ""} />
        <span className="cms-focal-point" style={{ left: `${focal.x}%`, top: `${focal.y}%` }} aria-hidden="true" />
      </button>
      <div className="cms-focal-previews" aria-label="How it crops">
        <span style={{ backgroundImage: `url("${asset.url}")`, backgroundPosition: `${focal.x}% ${focal.y}%` }} />
        <span style={{ backgroundImage: `url("${asset.url}")`, backgroundPosition: `${focal.x}% ${focal.y}%` }} />
        <span style={{ backgroundImage: `url("${asset.url}")`, backgroundPosition: `${focal.x}% ${focal.y}%` }} />
      </div>
      <p className="cms-hint">Click the most important part of the photo (a face, the stage). Crops on the website keep it in view.</p>
    </div> : asset.kind === "video" ? <video src={asset.url} controls preload="metadata" className="cms-video" /> : <a className="cms-file-preview" href={asset.url} target="_blank" rel="noopener noreferrer">⇩ Open {asset.name}</a>}

    <TextField label="File name" value={name} disabled={!editable} onChange={(event) => setName(event.target.value)} />
    {asset.kind === "image" && <TextField label="Description (alt text)" value={alt} disabled={!editable} maxLength={240} showCount onChange={(event) => setAlt(event.target.value)} help="Describe what's in the photo for people who can't see it, e.g. “Panel of four speakers at the 2025 youth summit, Nairobi”." />}
    <TextField label="Folder" value={folder} disabled={!editable} list="cms-folders" onChange={(event) => setFolder(event.target.value)} placeholder="e.g. Team, Partner logos, Summit 2025" />
    <datalist id="cms-folders">{folders.map((item) => <option key={item} value={item} />)}</datalist>
    {editable && <Button variant="primary" disabled={!dirty} busy={busy === "save"} onClick={async () => {
      setBusy("save");
      try { await update({ id: asset._id, name, altText: alt, folder, focalX: asset.kind === "image" ? focal.x : undefined, focalY: asset.kind === "image" ? focal.y : undefined }); toast("Saved"); } catch (error) { toast(errorMessage(error), "error"); } finally { setBusy(null); }
    }}>Save details</Button>}

    <dl className="cms-dl">
      <div><dt>Type</dt><dd>{asset.mimeType} · {formatSize(asset.size)}{asset.width ? ` · ${asset.width} × ${asset.height}px` : ""}</dd></div>
      <div><dt>Uploaded</dt><dd>{dateTime(asset.createdAt)} by {asset.uploadedBy}</dd></div>
      <div><dt>Used in</dt><dd>{uses.length ? <ul className="cms-plain-list">{uses.map((use) => <li key={use}>{use}</li>)}</ul> : "Not used anywhere yet"}</dd></div>
    </dl>

    <div className="cms-inline-actions">
      <Button size="sm" variant="ghost" onClick={async () => toast(await copyText(asset.url) ? "Link copied" : "Couldn't copy the link", "info")}>Copy link</Button>
      <a className="cms-button cms-button-ghost cms-button-sm" href={asset.url} target="_blank" rel="noopener noreferrer" download={asset.name}>Download</a>
      {editable && <>
        <Button size="sm" variant="ghost" busy={busy === "replace"} onClick={() => replaceInput.current?.click()}>Replace everywhere…</Button>
        <input ref={replaceInput} type="file" hidden accept={MEDIA_RULES[asset.kind].accept} onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          const problem = checkFile(file, asset.kind);
          if (problem) { toast(problem, "error"); return; }
          if (!(await confirm({ title: `Replace “${asset.name}” everywhere?`, body: `Every place that uses it (${uses.length || "none so far"}) will show “${file.name}” instead. The old file moves to the Bin.`, confirmLabel: "Replace" }))) return;
          setBusy("replace");
          try {
            const uploaded = await uploadMedia(file, asset.kind, { generateUploadUrl, registerMediaAsset }, { folder: asset.folder, altText: asset.altText });
            await replace({ from: asset._id, toStorageId: uploaded.storageId });
            toast("Replaced everywhere");
            onClose();
          } catch (error) { toast(errorMessage(error), "error"); } finally { setBusy(null); }
        }} />
        <Button size="sm" variant="ghost" className="cms-danger-text" onClick={async () => {
          if (!(await confirm({ title: `Move “${asset.name}” to the bin?`, body: uses.length ? `It's used in ${uses.length} ${uses.length === 1 ? "place" : "places"}, which will show no image until you choose another. You can restore it for 30 days.` : "You can restore it from the Bin for 30 days.", confirmLabel: "Move to bin", tone: "danger" }))) return;
          try { await remove({ id: asset._id }); toast("Moved to the bin"); onClose(); } catch (error) { toast(errorMessage(error), "error"); }
        }}>Move to bin</Button>
      </>}
    </div>
  </div>;
}
