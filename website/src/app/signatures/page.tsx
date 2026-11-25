import type { Metadata } from "next";
import PageFrame from "../page-frame";
import SignatureStudio from "./signature-studio";

export const metadata: Metadata = { title: "Email signatures | The Gathering & Co.", robots: { index: false, follow: false } };

/** For the team: build your company email signature, copy it and paste it into SiteBoma. Not listed in menus or search. */
export default function SignaturesPage() {
  return <PageFrame pageKey="signatures" section="Team" variant="paper" title={<>Your email<br /><em>signature.</em></>} description="Choose your name, check your details, copy your signature and paste it into SiteBoma. Every signature follows the same brand design." hideVisuals hideActions>
    <SignatureStudio />
  </PageFrame>;
}
