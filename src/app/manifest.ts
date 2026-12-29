import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Gulzar Books Admin Desk",
    short_name: "Gulzar Admin",
    description:
      "Operations, Catalog, Inventory, Finance, KYC & Lending Desk for Gulzar Books.",
    start_url: "/",
    display: "standalone",
    background_color: "#F3F6FB",
    theme_color: "#0A66A6",
    orientation: "portrait-primary",
    categories: ["business", "productivity"],
    icons: [
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/gulzar-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
