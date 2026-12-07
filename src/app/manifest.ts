import type { MetadataRoute } from "next";

// Lets "Add to Home Screen" open DailyLoop full-screen like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DailyLoop",
    short_name: "DailyLoop",
    description: "Small steps, every day.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#101010",
    theme_color: "#101010",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
