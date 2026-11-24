import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";

/**
 * Called by Convex after content changes so cached pages refresh straight
 * away. Needs REVALIDATE_SECRET here and SITE_URL + REVALIDATE_SECRET on Convex.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  const header = request.headers.get("authorization") ?? "";
  if (!secret || header !== `Bearer ${secret}`) {
    return Response.json({ ok: false }, { status: 401 });
  }
  let tags: unknown;
  try {
    tags = ((await request.json()) as { tags?: unknown }).tags;
  } catch {
    return Response.json({ ok: false, error: "Invalid body" }, { status: 400 });
  }
  if (!Array.isArray(tags)) return Response.json({ ok: false, error: "tags must be a list" }, { status: 400 });
  const clean = tags.filter((tag): tag is string => typeof tag === "string" && tag.length > 0 && tag.length <= 200).slice(0, 50);
  // Expire straight away, so the next visit gets the new version rather than the old one first.
  for (const tag of clean) revalidateTag(tag, { expire: 0 });
  return Response.json({ ok: true, revalidated: clean });
}
