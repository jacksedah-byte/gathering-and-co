"use client";

import { useId, useRef, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { CMS_MEDIA_REFERENCE_PREFIX, CONVEX_MEDIA_REFERENCE_PREFIX, saveCmsMedia, uploadToConvexStorage, useCmsMediaUrl } from "./cms-media";
import { isConvexConfigured } from "./cms-runtime-provider";

type CmsMediaFieldProps = {
  label: string;
  value?: string;
  kind: "image" | "video";
  onChange: (value: string) => void;
  helpText?: string;
  showUrl?: boolean;
};

const mediaLimits = {
  image: { accept: "image/jpeg,image/png,image/webp,image/gif", maxBytes: 20 * 1024 * 1024, maxLabel: "20 MB" },
  video: { accept: "video/mp4,video/webm", maxBytes: 80 * 1024 * 1024, maxLabel: "80 MB" },
};

export default function CmsMediaField({ label, value = "", kind, onChange, helpText, showUrl = true }: CmsMediaFieldProps) {
  const inputId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const generateUploadUrl = useMutation(api.cms.generateMediaUploadUrl);
  const registerMediaAsset = useMutation(api.cms.registerMediaAsset);
  const resolvedSource = useCmsMediaUrl(value);
  const isUploadedFile = value.startsWith(CMS_MEDIA_REFERENCE_PREFIX) || value.startsWith(CONVEX_MEDIA_REFERENCE_PREFIX);
  const limits = mediaLimits[kind];

  const handleUpload = async (file?: File) => {
    if (!file) return;
    setError("");
    if (!file.type.startsWith(`${kind}/`) || !limits.accept.split(",").includes(file.type)) {
      setError(kind === "image" ? "Choose a JPEG, PNG, WebP, or GIF image." : "Choose an MP4 or WebM video.");
      if (fileInput.current) fileInput.current.value = "";
      return;
    }
    if (file.size > limits.maxBytes) {
      setError(`This file is too large. Maximum size: ${limits.maxLabel}.`);
      if (fileInput.current) fileInput.current.value = "";
      return;
    }

    setUploading(true);
    try {
      if (isConvexConfigured) {
        const uploaded = await uploadToConvexStorage(file, generateUploadUrl);
        await registerMediaAsset({
          storageId: uploaded.storageId as Id<"_storage">,
          name: file.name,
          kind,
          mimeType: file.type || `${kind}/unknown`,
          size: file.size,
        });
        onChange(uploaded.reference);
      } else {
        onChange(await saveCmsMedia(file));
      }
    } catch {
      setError(
        isConvexConfigured
          ? "Upload failed. Check your connection and try again."
          : "Upload failed. Check this browser's available storage and try again.",
      );
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  return <div className="cms-media-field">
    {showUrl && <label htmlFor={`${inputId}-url`}>{label}<input id={`${inputId}-url`} type="url" value={isUploadedFile ? "" : value} onChange={(event) => onChange(event.target.value)} placeholder="Paste a media URL" /></label>}
    <div className="cms-media-actions">
      <button type="button" className="cms-media-upload" onClick={() => fileInput.current?.click()} disabled={uploading}>{uploading ? "Uploading..." : "Upload from device"}</button>
      {value && <button type="button" className="cms-media-clear" onClick={() => { onChange(""); setError(""); }}>Remove media</button>}
      <input ref={fileInput} id={inputId} type="file" accept={limits.accept} hidden onChange={(event) => void handleUpload(event.target.files?.[0])} />
      <span className="cms-media-limit">{kind === "image" ? "JPEG, PNG, WebP, GIF" : "MP4, WebM"} · up to {limits.maxLabel}</span>
    </div>
    {isUploadedFile && <p className="cms-media-file-note">{isConvexConfigured ? "Stored in Convex file storage." : "Uploaded file stored in this browser."}</p>}
    {resolvedSource && kind === "image" && <div className="cms-media-preview" role="img" aria-label={`${label} preview`} style={{ backgroundImage: `url("${resolvedSource}")` }} />}
    {resolvedSource && kind === "video" && <video className="cms-media-video-preview" src={resolvedSource} controls preload="metadata" />}
    {helpText && <small className="cms-media-help">{helpText}</small>}
    {error && <p className="cms-media-error" role="alert">{error}</p>}
  </div>;
}