import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "School Portal — Bangladesh's Best Academic Management",
    short_name: "School Portal",
    description: "Academic records, attendance, exams, fees, and guardian access",
    start_url: "/",
    display: "standalone",
    background_color: "#F7FAF5",
    theme_color: "#214A1E",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
