import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Unsent 2027 — Texts We're Not Sending",
    short_name: "Unsent '27",
    description:
      "Read the anonymous unsent texts people are leaving in 2026. Locks into a permanent time capsule in 24 hours.",
    start_url: "/",
    display: "standalone",
    background_color: "#07070A",
    theme_color: "#07070A",
    icons: [
      {
        src: "/icon",
        sizes: "32x32",
        type: "image/png",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
