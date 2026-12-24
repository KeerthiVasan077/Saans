import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "VayuReceipt",
    short_name: "VayuReceipt",
    description: "Cheapest Breath & Lung Coach with live AQI receipts and life-expectancy tracking.",
    start_url: "/",
    display: "standalone",
    background_color: "#EEEDE8",
    theme_color: "#111110",
    orientation: "portrait",
  };
}
