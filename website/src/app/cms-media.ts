"use client";

import { useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { isConvexConfigured } from "./cms-runtime-provider";
import { useCmsSeed } from "./cms-seed";

const DATABASE_NAME = "gathering-co-cms-media-v1";
const STORE_NAME = "assets";
export const CMS_MEDIA_REFERENCE_PREFIX = "cms-media:";
export const CONVEX_MEDIA_REFERENCE_PREFIX = "convex-media:";

type CmsMediaAsset = {
  id: string;
  name: string;
  type: string;
  blob: Blob;
  createdAt: number;
};

function openMediaDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Media storage could not be opened."));
  });
}

export async function saveCmsMedia(file: File): Promise<string> {
  const database = await openMediaDatabase();
  const id = crypto.randomUUID();
  const transaction = database.transaction(STORE_NAME, "readwrite");
  transaction.objectStore(STORE_NAME).add({
    id,
    name: file.name,
    type: file.type,
    blob: file,
    createdAt: Date.now(),
  } satisfies CmsMediaAsset);
  await new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("The media upload could not be saved."));
    transaction.onabort = () => reject(transaction.error ?? new Error("The media upload was cancelled."));
  });
  database.close();
  return `${CMS_MEDIA_REFERENCE_PREFIX}${id}`;
}

export async function uploadToConvexStorage(
  file: File,
  generateUploadUrl: () => Promise<string>,
): Promise<{ storageId: string; reference: string }> {
  const uploadUrl = await generateUploadUrl();
  const response = await fetch(uploadUrl, {
    method: "POST",
    headers: { "Content-Type": file.type },
    body: file,
  });
  if (!response.ok) throw new Error("The media upload failed.");
  const result = (await response.json()) as { storageId?: string };
  if (!result.storageId) throw new Error("Convex did not return a media ID.");
  return {
    storageId: result.storageId,
    reference: `${CONVEX_MEDIA_REFERENCE_PREFIX}${result.storageId}`,
  };
}

export async function uploadCmsMediaToConvex(
  file: File,
  generateUploadUrl: () => Promise<string>,
): Promise<string> {
  return (await uploadToConvexStorage(file, generateUploadUrl)).reference;
}

export async function migrateCmsMediaReference(value: string, generateUploadUrl: () => Promise<string>): Promise<string> {
  if (value.startsWith(CMS_MEDIA_REFERENCE_PREFIX)) {
    const asset = await readCmsMedia(value);
    if (!asset) return value;
    return uploadCmsMediaToConvex(
      new File([asset.blob], asset.name, { type: asset.type || asset.blob.type }),
      generateUploadUrl,
    );
  }
  if (value.startsWith("data:image/")) {
    const blob = await (await fetch(value)).blob();
    return uploadCmsMediaToConvex(new File([blob], "cms-legacy-image", { type: blob.type }), generateUploadUrl);
  }
  return value;
}

export async function migrateCmsMediaTree<T>(
  value: T,
  generateUploadUrl: () => Promise<string>,
  cache = new Map<string, Promise<string>>(),
): Promise<T> {
  if (typeof value === "string") {
    if (!value.startsWith(CMS_MEDIA_REFERENCE_PREFIX) && !value.startsWith("data:image/")) return value;
    let migration = cache.get(value);
    if (!migration) {
      migration = migrateCmsMediaReference(value, generateUploadUrl);
      cache.set(value, migration);
    }
    return await migration as T;
  }
  if (Array.isArray(value)) {
    return await Promise.all(value.map((item) => migrateCmsMediaTree(item, generateUploadUrl, cache))) as T;
  }
  if (value && typeof value === "object") {
    const entries = await Promise.all(Object.entries(value).map(async ([key, item]) => [key, await migrateCmsMediaTree(item, generateUploadUrl, cache)] as const));
    return Object.fromEntries(entries) as T;
  }
  return value;
}

function readCmsMedia(reference: string): Promise<CmsMediaAsset | null> {
  return new Promise(async (resolve, reject) => {
    try {
      const database = await openMediaDatabase();
      const transaction = database.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).get(reference.slice(CMS_MEDIA_REFERENCE_PREFIX.length));
      request.onsuccess = () => {
        database.close();
        resolve((request.result as CmsMediaAsset | undefined) ?? null);
      };
      request.onerror = () => {
        database.close();
        reject(request.error ?? new Error("The uploaded media could not be read."));
      };
    } catch (error) {
      reject(error);
    }
  });
}

export function useCmsMediaUrl(source?: string): string {
  const [resolvedMedia, setResolvedMedia] = useState<{ source: string; url: string } | null>(null);
  const convexStorageId = source?.startsWith(CONVEX_MEDIA_REFERENCE_PREFIX)
    ? source.slice(CONVEX_MEDIA_REFERENCE_PREFIX.length) as Id<"_storage">
    : undefined;
  const convexUrl = useQuery(api.cms.getMediaUrl, isConvexConfigured && convexStorageId ? { storageId: convexStorageId } : "skip");
  const seededUrl = useCmsSeed().media[source ?? ""];

  useEffect(() => {
    let active = true;
    let objectUrl = "";
    if (!source?.startsWith(CMS_MEDIA_REFERENCE_PREFIX)) return;
    readCmsMedia(source).then((asset) => {
      if (!asset) return;
      objectUrl = URL.createObjectURL(asset.blob);
      if (active) setResolvedMedia({ source, url: objectUrl });
      else URL.revokeObjectURL(objectUrl);
    }).catch(() => undefined);

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [source]);

  if (!source) return "";
  if (source.startsWith(CONVEX_MEDIA_REFERENCE_PREFIX)) return convexUrl ?? seededUrl ?? "";
  if (!source.startsWith(CMS_MEDIA_REFERENCE_PREFIX)) return source;
  return resolvedMedia?.source === source ? resolvedMedia.url : "";
}