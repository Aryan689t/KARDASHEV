import type { ArticleCategoryDto, PublishStatus } from "./articles";

export interface PublishedUpdateSummaryDto {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  organization: string | null;
  officialUrl: string | null;
  notificationDate: string | null;
  deadline: string | null;
  publishedAt: string | null;
  categories: Array<{
    category: {
      id: string;
      name: string;
      slug: string;
    };
  }>;
}

export interface PublishedUpdateDetailDto extends PublishedUpdateSummaryDto {
  updatedAt: string;
  creator: {
    id: string;
    fullName: string;
  };
}

export interface AdminUpdateDto {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  organization: string | null;
  officialUrl: string | null;
  notificationDate: string | null;
  deadline: string | null;
  status: PublishStatus;
  createdBy: string;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  creator: {
    id: string;
    fullName: string;
  };
  categories: Array<{
    category: ArticleCategoryDto;
  }>;
}
