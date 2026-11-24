import PageFrameClient, { type PageFrameProps } from "./page-frame-client";
import { CmsSeedProvider } from "./cms-seed";
import { getPageBundle } from "./cms-data";

export type { PageFrameProps };

/**
 * Reads the page's published CMS hero, wording and photos on the server before sending the
 * page, so visitors see the current version straight away instead of the built-in one first.
 */
export default async function PageFrame(props: PageFrameProps) {
  const { page, media } = await getPageBundle(props.pageKey);
  return <CmsSeedProvider seed={{ pages: { [props.pageKey]: page }, media }}><PageFrameClient {...props} /></CmsSeedProvider>;
}
