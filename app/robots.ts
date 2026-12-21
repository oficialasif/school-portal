import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/schools", "/verify", "/privacy", "/terms"],
        disallow: ["/api/"],
      },
    ],
  };
}
