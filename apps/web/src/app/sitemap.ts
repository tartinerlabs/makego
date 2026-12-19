import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: "https://tinkroo.com" },
    { url: "https://tinkroo.com/privacy" },
    { url: "https://tinkroo.com/terms" },
  ];
}
