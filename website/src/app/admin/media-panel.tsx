"use client";

import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { uploadToConvexStorage } from "../cms-media";

type MediaAsset = {
  _id: Id<"mediaAssets">;
  storageId: Id<"_storage">;
  name: string;
  kind: "image" | "video";
  mimeType: string;
  size: number;
  altText?: string;
  folder?: string;
  createdAt: number;
  uploadedBy: string;
  url: string;
};

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MediaPanel() {
  const assets = useQuery(api.cms.listMediaAssets) as MediaAsset[] | undefined;
  const generateUploadUrl = useMutation(api.cms.generateMediaUploadUrl);
  const registerMediaAsset = useMutation(api.cms.registerMediaAsset);
  const updateMediaAsset = useMutation(api.cms.updateMediaAsset);
  const deleteMediaAsset = useMutation(api.cms.deleteMediaAsset);
  const inputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return assets ?? [];
    return (assets ?? []).filter((asset) =>
      `${asset.name} ${asset.folder ?? ""} ${asset.uploadedBy}`.toLowerCase().includes(query),
    );
  }, [assets, search]);

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setError("");
    setNotice("");
    const uploaded: string[] = [];
    try {
      for (const file of Array.from(files)) {
        const isImage = file.type.startsWith("image/");
        const isVideo = file.type.startsWith("video/");
        if (!isImage && !isVideo) {
          throw new Error(`${file.name} is not an image or video.`);
        }
        if (file.size > 80 * 1024 * 1024) {
          throw new Error(`${file.name} is larger than 80 MB.`);
        }
        const result = await uploadToConvexStorage(file, generateUploadUrl);
        await registerMediaAsset({
          storageId: result.storageId as Id<"_storage">,
          name: file.name,
          kind: isImage ? "image" : "video",
          mimeType: file.type,
          size: file.size,
        });
        uploaded.push(file.name);
      }
      setNotice(
        uploaded.length === 1
          ? `${uploaded[0]} added to the media library.`
          : `${uploaded.length} files added to the media library.`,
      );
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "The upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const copyReference = async (asset: MediaAsset) => {
    await navigator.clipboard.writeText(`convex-media:${asset.storageId}`);
    setNotice(`Copied a reference for ${asset.name}.`);
    window.setTimeout(() => setNotice(""), 2400);
  };

  const rename = async (asset: MediaAsset) => {
    const name = window.prompt("Media name", asset.name);
    if (name === null) return;
    const altText = window.prompt("Alt text (for images and accessibility)", asset.altText ?? "");
    try {
      await updateMediaAsset({ id: asset._id, name, altText: altText ?? undefined });
      setNotice("Media details updated.");
    } catch (updateError) {
      window.alert(updateError instanceof Error ? updateError.message : "Unable to update media.");
    }
  };

  return (
    <>
      <div className="admin-page-title">
        <div>
          <p className="admin-kicker">ASSETS · CONVEX STORAGE</p>
          <h1>Media library</h1>
          <p className="admin-title-sub">
            Every uploaded image and video is stored in Convex and reusable across the site.
          </p>
        </div>
        <div className="admin-subhead-actions">
          <button
            className="admin-primary"
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? "Uploading…" : "+ Upload media"}
          </button>
          <input
            ref={inputRef}
            type="file"
            hidden
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
            onChange={(event) => void handleFiles(event.target.files)}
          />
        </div>
      </div>

      <div className="preview-notice">
        <span>i</span>
        <p>
          <b>Stored in Convex.</b> Copy a media reference to reuse the file in page content.
          Images up to 20 MB and video up to 80 MB are supported by the upload fields.
        </p>
      </div>

      {error && (
        <div className="form-error" role="alert" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}
      {notice && (
        <div className="admin-note" role="status" style={{ marginBottom: 16 }}>
          {notice}
        </div>
      )}

      <section className="admin-box">
        <div className="admin-subhead" style={{ padding: "16px 18px 0" }}>
          <div>
            <p className="admin-kicker">LIBRARY</p>
            <h2>{assets?.length ?? 0} assets</h2>
          </div>
          <label className="media-search">
            <span className="sr-only">Search media</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search media…"
            />
          </label>
        </div>
        <div className="media-library-grid">
          {assets === undefined ? (
            <div className="partner-admin-empty">Loading the media library…</div>
          ) : visible.length === 0 ? (
            <div className="partner-admin-empty">
              {assets.length === 0
                ? "No media yet. Upload a logo, portrait or event photograph to begin."
                : "No assets match this search."}
            </div>
          ) : (
            visible.map((asset) => (
              <article className="media-card" key={asset._id}>
                <div className="media-card-preview">
                  {asset.kind === "image" ? (
                    asset.url ? (
                      <img src={asset.url} alt={asset.altText || asset.name} loading="lazy" />
                    ) : (
                      "▧"
                    )
                  ) : (
                    "▶"
                  )}
                </div>
                <div className="media-card-body">
                  <b title={asset.name}>{asset.name}</b>
                  <small>
                    {formatSize(asset.size)} · {asset.mimeType || asset.kind} ·{" "}
                    {new Date(asset.createdAt).toLocaleDateString()}
                  </small>
                  <div className="media-card-actions">
                    <button type="button" onClick={() => void copyReference(asset)}>
                      Copy ref
                    </button>
                    <button type="button" onClick={() => void rename(asset)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="row-delete-action"
                      aria-label={`Delete ${asset.name}`}
                      onClick={() => {
                        if (window.confirm(`Delete ${asset.name} from storage? This cannot be undone.`)) {
                          void deleteMediaAsset({ id: asset._id }).catch((deleteError: unknown) =>
                            window.alert(
                              deleteError instanceof Error
                                ? deleteError.message
                                : "Unable to delete media.",
                            ),
                          );
                        }
                      }}
                    >
                      ×
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </>
  );
}
