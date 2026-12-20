import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "School Portal",
    short_name: "School",
    description: "Academic records, attendance, exams, fees, and guardian access",
    start_url: "/",
    display: "standalone",
    background_color: "#fafafa",
    theme_color: "#11999E",
    orientation: "portrait-primary",
  };
}
