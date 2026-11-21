import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "Gudang Resto Timur Tengah", short_name: "Gudang", start_url: "/", display: "standalone", background_color: "#eef2f7", theme_color: "#1c2128",
    icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" }, { src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] };
}
