import type { MetadataRoute } from "next";

// This is a private tool for clients and the team. Nothing here belongs in a
// search engine, so every crawler is told to stay out of all of it.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
