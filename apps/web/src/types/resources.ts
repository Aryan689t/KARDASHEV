import type { ArticleCategoryDto, PublishStatus } from "./articles";

export type ResourceFileType = "text/uri-list" | "application/pdf";

export interface UploadedPdfDto {
  storagePath: string;
  publicUrl: string;
  originalFileName: string;
  mimeType: "application/pdf";
  fileSize: number;
  sha256Checksum?: string;
}

export interface ResourceVersionDto {
  id: string;
  resourceId: string;
  versionNumber: number;
  filePath: string;
  fileName: string;
  fileType: ResourceFileType;
  fileSize: number | null;
  sha256Checksum: string | null;
  isActive: boolean;
  downloadUrl: string | null;
  uploader: {
    id: string;
    fullName: string;
  };
  createdAt: string;
}

export interface PublishedResourceSummaryDto {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  filePath: string;
  fileName: string;
  fileType: ResourceFileType;
  fileSize: number | null;
  isExternalLink: boolean;
  downloadUrl: string | null;
  publishedAt: string | null;
  categories: Array<{
    category: {
      id: string;
      name: string;
      slug: string;
    };
  }>;
}

export interface PublishedResourceDetailDto extends PublishedResourceSummaryDto {
  updatedAt: string;
  uploader: {
    id: string;
    fullName: string;
  };
}

export interface AdminResourceDto {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  filePath: string;
  fileName: string;
  fileType: ResourceFileType;
  fileSize: number | null;
  isExternalLink: boolean;
  downloadUrl: string | null;
  status: PublishStatus;
  uploadedBy: string;
  publishedAt: string | null;
  deletedAt?: string | null;
  deletedBy?: string | null;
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
