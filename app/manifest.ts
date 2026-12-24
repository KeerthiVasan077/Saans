import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lung Receipt",
    short_name: "Lung Receipt",
    description: "Zero-scroll commute & air-quality coach with cigarette-equivalent receipts.",
    start_url: "/",
    display: "standalone",
    background_color: "#EEEDE8",
    theme_color: "#111110",
    orientation: "portrait",
  };
}
