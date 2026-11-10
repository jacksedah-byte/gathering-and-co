import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../admin/admin.css";

export const metadata: Metadata = {
  title: "CMS preview | The Gathering & Co.",
  robots: { index: false, follow: false },
};

export default function CmsDemoLayout({ children }: { children: ReactNode }) {
  return children;
}
