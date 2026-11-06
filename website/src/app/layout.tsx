import type { Metadata } from "next";
import CmsDesignProvider from "./cms-design-provider";
import CmsRuntimeProvider from "./cms-runtime-provider";
import "./globals.css";
import "./reference.css";

export const metadata: Metadata = {
  title: "The Gathering & Co. | Good things happen when people come together",
  description: "We create and deliver meaningful gatherings, experiences and convenings that bring people, ideas and opportunities into the same room.",
  openGraph: {
    title: "The Gathering & Co.",
    description: "Every gathering begins with a reason.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <CmsRuntimeProvider>
          <CmsDesignProvider>{children}</CmsDesignProvider>
        </CmsRuntimeProvider>
      </body>
    </html>
  );
}
