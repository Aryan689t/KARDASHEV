import type { MetadataRoute } from "next";
import { PLACEHOLDER_CURRENT_AFFAIRS } from "@/data/current-affairs-placeholders";
import { PLACEHOLDER_PRACTICE_SETS } from "@/data/practice-placeholders";
import { PLACEHOLDER_STUDY_RESOURCES } from "@/data/resources-placeholders";
import { PLACEHOLDER_UPDATES_LIST } from "@/data/updates-placeholders";
import { PLACEHOLDER_VIDEOS_LIBRARY } from "@/data/videos-placeholders";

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
    "/contact",
  ].map((route) => ({
    url: `${SITE_URL}${route}`,
  }));

  const articleRoutes = PLACEHOLDER_CURRENT_AFFAIRS.map((item) => ({
    url: `${SITE_URL}/current-affairs/${item.slug}`,
  }));

  const resourceRoutes = PLACEHOLDER_STUDY_RESOURCES.map((item) => ({
    url: `${SITE_URL}/study-resources/${item.slug}`,
  }));

  const videoRoutes = PLACEHOLDER_VIDEOS_LIBRARY.map((item) => ({
    url: `${SITE_URL}/videos/${item.slug}`,
  }));

  const updateRoutes = PLACEHOLDER_UPDATES_LIST.map((item) => ({
    url: `${SITE_URL}/updates/${item.slug}`,
  }));

  const practiceRoutes = PLACEHOLDER_PRACTICE_SETS.map((item) => ({
    url: `${SITE_URL}/practice/${item.slug}`,
  }));

  return [
    ...staticRoutes,
    ...articleRoutes,
    ...resourceRoutes,
    ...videoRoutes,
    ...updateRoutes,
    ...practiceRoutes,
  ];
}
