import type { Metadata } from "next";
import { CurrentAffairsSection } from "@/components/home/current-affairs-section";
import { EducatorIntroSection } from "@/components/home/educator-intro-section";
import { FinalCtaSection } from "@/components/home/final-cta-section";
import { HeroSection } from "@/components/home/hero-section";
import { PracticeSection } from "@/components/home/practice-section";
import { ResourcesSection } from "@/components/home/resources-section";
import { UpdatesSection } from "@/components/home/updates-section";
import { VideosSection } from "@/components/home/videos-section";
import { HOMEPAGE_REVALIDATE_SECONDS } from "@/lib/cache";
import { listPublishedArticles } from "@/services/articles.service";
import { listPublishedQuestions } from "@/services/questions.service";
import { listPublishedQuizzes } from "@/services/quizzes.service";
import { listPublishedResources } from "@/services/resources.service";
import { listPublishedUpdates } from "@/services/updates.service";
import { listPublishedVideos } from "@/services/videos.service";
import type {
  ArticlePreview,
  ExamUpdatePreview,
  ResourcePreview,
  VideoPreview,
} from "@/types/content";

export const revalidate = 30;

export const metadata: Metadata = {
  title: {
    absolute: "Kardashev SK Academy | UPSC & State PCS Preparation",
  },
  description:
    "Think. Lead. Transform. Structured current affairs, study resources, video lectures, UPSC & State PCS updates, and MCQ practice.",
};

function isSafeHttpUrl(url: string): boolean {
  return url.startsWith("https://") || url.startsWith("http://");
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "Published";
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default async function HomePage() {
  const [
    articlesRes,
    videosRes,
    resourcesRes,
    updatesRes,
    questionsRes,
    quizzesRes,
  ] = await Promise.allSettled([
    listPublishedArticles(
      { page: 1, limit: 3 },
      { revalidate: HOMEPAGE_REVALIDATE_SECONDS }
    ),
    listPublishedVideos(
      { page: 1, limit: 3 },
      { revalidate: HOMEPAGE_REVALIDATE_SECONDS }
    ),
    listPublishedResources(
      { page: 1, limit: 3, sort: "latest" },
      { revalidate: HOMEPAGE_REVALIDATE_SECONDS }
    ),
    listPublishedUpdates(
      { page: 1, limit: 3, sort: "latest" },
      { revalidate: HOMEPAGE_REVALIDATE_SECONDS }
    ),
    listPublishedQuestions(
      { page: 1, limit: 1 },
      { revalidate: HOMEPAGE_REVALIDATE_SECONDS }
    ),
    listPublishedQuizzes(
      { page: 1, limit: 1 },
      { revalidate: HOMEPAGE_REVALIDATE_SECONDS }
    ),
  ]);

  const articlesUnavailable = articlesRes.status === "rejected";
  const articleItems: ArticlePreview[] =
    articlesRes.status === "fulfilled"
      ? articlesRes.value.items.map((item) => ({
          slug: item.slug,
          title: item.title,
          category: item.categories[0]?.category.name ?? "Current Affairs",
          publishedAt: formatDate(item.publishedAt),
          excerpt: item.excerpt ?? "",
        }))
      : [];

  const videosUnavailable = videosRes.status === "rejected";
  const videoItems: VideoPreview[] =
    videosRes.status === "fulfilled"
      ? videosRes.value.items.map((item) => ({
          slug: item.slug,
          title: item.title,
          category: item.categories[0]?.category.name ?? "Video Lecture",
          youtubeVideoId: item.youtubeVideoId,
          youtubeUrl: `https://www.youtube.com/watch?v=${item.youtubeVideoId}`,
        }))
      : [];

  const resourcesUnavailable = resourcesRes.status === "rejected";
  const resourceItems: ResourcePreview[] =
    resourcesRes.status === "fulfilled"
      ? resourcesRes.value.items.map((item) => {
          const targetUrl = item.downloadUrl ?? item.filePath;
          return {
            slug: item.slug,
            title: item.title,
            subject: item.categories[0]?.category.name ?? "Study Material",
            description: item.description ?? "",
            format:
              item.fileType === "application/pdf" ? "PDF" : "External Link",
            fileUrl: isSafeHttpUrl(targetUrl) ? targetUrl : undefined,
          };
        })
      : [];

  const updatesUnavailable = updatesRes.status === "rejected";
  const updateItems: ExamUpdatePreview[] =
    updatesRes.status === "fulfilled"
      ? updatesRes.value.items.map((item) => ({
          slug: item.slug,
          title: item.title,
          organization: item.organization ?? "Official Notice",
          publishedAt: formatDate(item.publishedAt),
          deadline: item.deadline
            ? `Deadline: ${formatDate(item.deadline)}`
            : undefined,
          officialUrl:
            item.officialUrl && isSafeHttpUrl(item.officialUrl)
              ? item.officialUrl
              : undefined,
          category: item.categories[0]?.category.name,
          summary: item.description ?? undefined,
          isExpired:
            item.deadline !== null &&
            new Date(item.deadline).getTime() < Date.now(),
        }))
      : [];

  const questionCount =
    questionsRes.status === "fulfilled"
      ? questionsRes.value.pagination.total
      : null;
  const quizCount =
    quizzesRes.status === "fulfilled"
      ? quizzesRes.value.pagination.total
      : null;

  return (
    <>
      <HeroSection />
      <EducatorIntroSection />
      <CurrentAffairsSection
        items={articleItems}
        unavailable={articlesUnavailable}
      />
      <VideosSection items={videoItems} unavailable={videosUnavailable} />
      <ResourcesSection
        items={resourceItems}
        unavailable={resourcesUnavailable}
      />
      <UpdatesSection items={updateItems} unavailable={updatesUnavailable} />
      <PracticeSection questionCount={questionCount} quizCount={quizCount} />
      <FinalCtaSection />
    </>
  );
}
