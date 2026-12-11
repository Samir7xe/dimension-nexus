import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "DIMENSION NEXUS",
    short_name: "NEXUS",
    description:
      "Explore digital products, applications, AI platforms, and technology innovations.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "any",
    background_color: "#07111f",
    theme_color: "#07111f",
    categories: ["technology", "productivity", "utilities"],
    lang: "en",
  };
}
