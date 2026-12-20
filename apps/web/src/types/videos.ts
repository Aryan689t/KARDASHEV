import type { ArticleCategoryDto, PublishStatus } from "./articles";

export interface PublishedVideoSummaryDto {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  youtubeVideoId: string;
  thumbnailUrl: string | null;
  publishedAt: string | null;
  categories: Array<{
    category: {
      id: string;
      name: string;
      slug: string;
    };
  }>;
}

export interface PublishedVideoDetailDto extends PublishedVideoSummaryDto {
  updatedAt: string;
  uploader: {
    id: string;
    fullName: string;
  };
}

export interface AdminVideoDto {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  youtubeVideoId: string;
  thumbnailUrl: string | null;
  status: PublishStatus;
  uploadedBy: string;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  uploader: {
    id: string;
    fullName: string;
  };
  categories: Array<{
    category: ArticleCategoryDto;
  }>;
}

export interface YouTubeSyncResultDto {
  channelId: string;
  channelTitle: string;
  channelHandle: string;
  totalFetched: number;
  importedCount: number;
  skippedExistingCount: number;
  skippedUnavailableCount: number;
  failedCount: number;
  partialSync: boolean;
  truncatedReason: string | null;
  importedVideos: Array<{
    id: string;
    title: string;
    slug: string;
    youtubeVideoId: string;
  }>;
  errors: Array<{
    youtubeVideoId: string;
    title: string;
    reason: string;
  }>;
}
