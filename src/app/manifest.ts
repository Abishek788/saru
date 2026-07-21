import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Saru",
    short_name: "Saru",
    description: "A paycheck-by-paycheck path to your first home.",
    start_url: "/roadmap",
    display: "standalone",
    background_color: "#141311",
    theme_color: "#141311",
    orientation: "portrait",
    categories: ["finance", "productivity"],
  };
}
