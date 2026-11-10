"use client";

import type { Id } from "../../../convex/_generated/dataModel";

export type MediaKind = "image" | "video" | "document";

export const MEDIA_RULES: Record<MediaKind, { accept: string; maxBytes: number; label: string; types: string }> = {
  image: { accept: "image/jpeg,image/png,image/webp,image/gif,image/svg+xml", maxBytes: 20 * 1024 * 1024, label: "20 MB", types: "JPEG, PNG, WebP, GIF or SVG" },
  video: { accept: "video/mp4,video/webm", maxBytes: 100 * 1024 * 1024, label: "100 MB", types: "MP4 or WebM" },
  document: {
    accept: [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/zip",
      "application/x-zip-compressed",
    ].join(","),
    maxBytes: 50 * 1024 * 1024,
    label: "50 MB",
    types: "PDF, Word, PowerPoint, Excel or ZIP",
  },
};

export function kindOf(file: File): MediaKind | null {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  if (MEDIA_RULES.document.accept.split(",").includes(file.type)) return "document";
  if (/\.(pdf|docx?|pptx?|xlsx?|zip)$/i.test(file.name)) return "document";
  return null;
}

export function checkFile(file: File, kind: MediaKind): string | null {
  const rules = MEDIA_RULES[kind];
  const actual = kindOf(file);
  if (actual !== kind || (kind !== "document" && !rules.accept.split(",").includes(file.type))) {
    return `Choose a ${rules.types} file.`;
  }
  if (file.size > rules.maxBytes) return `“${file.name}” is too large. The limit is ${rules.label}.`;
  return null;
}

const MAX_EDGE = 2400;

/**
 * Shrinks large photos before upload: longest edge 2400px, re-encoded as WebP.
 * GIFs (may be animated), SVGs and already-small files are left untouched.
 */
export async function prepareImage(file: File): Promise<{ file: File; width?: number; height?: number; saved: number }> {
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.type === "image/svg+xml") {
    return { file, saved: 0 };
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return { file, saved: 0 };
  }
  const { width, height } = bitmap;
  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
  if (scale === 1 && file.size < 900 * 1024) {
    bitmap.close();
    return { file, width, height, saved: 0 };
  }
  const targetWidth = Math.round(width * scale);
  const targetHeight = Math.round(height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    return { file, width, height, saved: 0 };
  }
  context.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
  if (!blob || blob.size >= file.size) return { file, width, height, saved: 0 };
  const name = file.name.replace(/\.[^.]+$/, "") + ".webp";
  return { file: new File([blob], name, { type: "image/webp" }), width: targetWidth, height: targetHeight, saved: file.size - blob.size };
}

type UploadDeps = {
  generateUploadUrl: () => Promise<string>;
  registerMediaAsset: (args: {
    storageId: Id<"_storage">;
    name: string;
    kind: MediaKind;
    mimeType: string;
    size: number;
    width?: number;
    height?: number;
    folder?: string;
    altText?: string;
  }) => Promise<unknown>;
};

/** Uploads one file to Convex storage and records it in the media library. */
export async function uploadMedia(original: File, kind: MediaKind, deps: UploadDeps, extra?: { folder?: string; altText?: string }) {
  const prepared = kind === "image" ? await prepareImage(original) : { file: original, saved: 0 } as { file: File; width?: number; height?: number; saved: number };
  const uploadUrl = await deps.generateUploadUrl();
  const response = await fetch(uploadUrl, {
    method: "POST",
    headers: { "Content-Type": prepared.file.type || "application/octet-stream" },
    body: prepared.file,
  });
  if (!response.ok) throw new Error("The upload didn't finish. Check your connection and try again.");
  const { storageId } = (await response.json()) as { storageId: Id<"_storage"> };
  await deps.registerMediaAsset({
    storageId,
    name: original.name,
    kind,
    mimeType: prepared.file.type || "application/octet-stream",
    size: prepared.file.size,
    width: prepared.width,
    height: prepared.height,
    folder: extra?.folder,
    altText: extra?.altText,
  });
  return { storageId, reference: `convex-media:${storageId}`, saved: prepared.saved, file: prepared.file };
}

export function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
