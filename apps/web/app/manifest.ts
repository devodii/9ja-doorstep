import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "9ja Doorstep",
    short_name: "Doorstep",
    start_url: "/rider",
    display: "standalone",
    background_color: "#0f0f0f",
    theme_color: "#00663a",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
