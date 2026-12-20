export type PublishStatus = "draft" | "published" | "archived";

export interface TiptapMark {
  type: "bold" | "italic" | "underline" | "strike" | "code" | "link";
  attrs?: Record<string, unknown>;
}

export interface TiptapNode {
  type: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: TiptapMark[];
  content?: TiptapNode[];
}

export interface TiptapDocument {
  type: "doc";
  content: TiptapNode[];
}

export interface ArticleCategoryDto {
  id: string;
  name: string;
  slug: string;
  contentType?: string;
  isActive: boolean;
}

export interface PublishedArticleSummaryDto {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  featuredImageUrl: string | null;
  publishedAt: string | null;
  categories: Array<{
    category: {
      id: string;
      name: string;
      slug: string;
    };
  }>;
}

export interface PublishedArticleDetailDto extends PublishedArticleSummaryDto {
  content: TiptapDocument;
  updatedAt: string;
  author: {
    id: string;
    fullName: string;
  };
}

export interface AdminArticleDto {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: TiptapDocument;
  featuredImageUrl: string | null;
  status: PublishStatus;
  authorId: string;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    fullName: string;
  };
  categories: Array<{
    category: ArticleCategoryDto;
  }>;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta;
}
