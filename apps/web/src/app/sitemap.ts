import type { MetadataRoute } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.kardashevskacademy.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    "",
    "/about",
    "/current-affairs",
    "/study-resources",
    "/videos",
    "/updates",
    "/practice",
    "/practice/questions",
    "/practice/tests",
    "/contact",
  ].map((route) => ({
    url: `${SITE_URL}${route}`,
  }));

  return staticRoutes;
}
