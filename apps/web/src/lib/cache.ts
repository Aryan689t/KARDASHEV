export const HOMEPAGE_REVALIDATE_SECONDS = 30;
export const PUBLIC_LIST_REVALIDATE_SECONDS = 60;
export const CATEGORIES_REVALIDATE_SECONDS = 300;

export const CACHE_TAGS = {
  articles: "articles",
  resources: "resources",
  videos: "videos",
  updates: "updates",
  questions: "questions",
  quizzes: "quizzes",
  categories: "categories",
} as const;

export type RevalidationTarget = keyof typeof CACHE_TAGS;

export const VALID_REVALIDATION_TARGETS = Object.keys(
  CACHE_TAGS
) as RevalidationTarget[];

export const REVALIDATION_PATHS: Record<RevalidationTarget, string[]> = {
  articles: ["/", "/current-affairs"],
  resources: ["/", "/study-resources"],
  videos: ["/", "/videos"],
  updates: ["/", "/updates"],
  questions: ["/", "/practice/questions"],
  quizzes: ["/", "/practice/tests"],
  categories: [
    "/",
    "/current-affairs",
    "/study-resources",
    "/videos",
    "/updates",
    "/practice/questions",
    "/practice/tests",
  ],
};

export interface PublicCacheOptions {
  revalidate?: number;
  tags?: string[];
}

export function buildPublicFetchOptions(
  defaultTag: RevalidationTarget,
  options?: PublicCacheOptions,
  defaultRevalidate: number = PUBLIC_LIST_REVALIDATE_SECONDS
): { next: { revalidate: number; tags: string[] } } {
  const tags = Array.from(
    new Set([CACHE_TAGS[defaultTag], ...(options?.tags ?? [])])
  );
  return {
    next: {
      revalidate: options?.revalidate ?? defaultRevalidate,
      tags,
    },
  };
}
