import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "The Gathering & Co.",
    short_name: "Gathering & Co.",
    description: "Purposeful gatherings, events and experiences.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf5f0",
    theme_color: "#1f3954",
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
