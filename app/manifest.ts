import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DocuLab",
    short_name: "DocuLab",
    description: "Collaborative native DOCX workspace",
    start_url: "/",
    display: "standalone",
    background_color: "#faf8ff",
    theme_color: "#0037b0",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
