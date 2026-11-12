import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../../../convex/_generated/api";
import { liveDocumentFor } from "../../../cms-data";

/** Counts the download, then sends the visitor to the file. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!convexUrl || !/^[a-z0-9]{10,64}$/i.test(id)) return new Response("Not found", { status: 404 });
  try {
    const url = await new ConvexHttpClient(convexUrl).mutation(api.site.recordDownload, { id });
    if (!url) return new Response("Not found", { status: 404 });
    const live = liveDocumentFor(url);
    return Response.redirect(live ? new URL(live, _request.url).toString() : url, 302);
  } catch {
    return new Response("The download is unavailable right now. Please try again shortly.", { status: 503 });
  }
}
