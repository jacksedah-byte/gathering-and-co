/** Company documents that ship with the website, listed on Resources alongside anything added in the CMS. */
export const BUILTIN_DOWNLOADS = [
  {
    id: "capability-statement",
    title: "Capability statement",
    description: "Who we are, the seven services we offer, how we work and the team behind The Gathering & Co. Two pages, for procurement and partner files.",
    href: "/downloads/the-gathering-and-co-capability-statement.pdf",
    format: "PDF",
    size: 97495,
    pages: 2,
  },
  {
    id: "sponsorship-prospectus",
    title: "Partnership & sponsorship prospectus",
    description: "Why partner with us, the platforms in development, the ways organisations can partner and how a partnership comes together.",
    href: "/downloads/the-gathering-and-co-sponsorship-prospectus.pdf",
    format: "PDF",
    size: 178536,
    pages: 4,
  },
] as const;

export type BuiltinDownload = (typeof BUILTIN_DOWNLOADS)[number];
