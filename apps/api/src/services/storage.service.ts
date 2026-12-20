import { createHash, randomUUID } from "node:crypto";
import path from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";
import { env } from "../config/env";
import { getSupabaseAdmin } from "../config/supabase";
import { AppError } from "../middleware/errorHandler";

export const MAX_PDF_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB
const PDF_MAGIC_BYTES = Buffer.from("%PDF-", "ascii");

export interface UploadedFileInput {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

export interface UploadedPdfResult {
  storagePath: string;
  publicUrl: string;
  originalFileName: string;
  mimeType: "application/pdf";
  fileSize: number;
  sha256Checksum: string;
}

export interface StoredPdfObjectInfo {
  storagePath: string;
  fileSize?: number;
  mimeType?: string;
  updatedAt?: string;
}

export interface StorageDependencies {
  getClient: () => SupabaseClient | null;
  getBucket: () => string | undefined;
}

const defaultDeps: StorageDependencies = {
  getClient: getSupabaseAdmin,
  getBucket: () => env.SUPABASE_STORAGE_BUCKET,
};

export function isExternalUrl(value: string): boolean {
  return value.startsWith("https://") || value.startsWith("http://");
}

export function isSafeStoragePath(value: string): boolean {
  return (
    value.startsWith("resources/") &&
    value.endsWith(".pdf") &&
    !value.includes("..") &&
    !value.includes("\\")
  );
}

export function buildSafePdfStoragePath(now: Date = new Date()): string {
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `resources/${year}/${month}/${randomUUID()}.pdf`;
}

export function validatePdfFile(file: UploadedFileInput): void {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ext !== ".pdf") {
    throw new AppError(
      400,
      "INVALID_FILE_TYPE",
      "Only .pdf files are allowed."
    );
  }

  if (file.mimetype !== "application/pdf") {
    throw new AppError(
      400,
      "INVALID_FILE_TYPE",
      "Invalid MIME type. Only application/pdf is allowed."
    );
  }

  if (file.size <= 0) {
    throw new AppError(400, "INVALID_FILE", "Uploaded PDF file is empty.");
  }

  if (file.size > MAX_PDF_UPLOAD_BYTES) {
    throw new AppError(
      413,
      "PAYLOAD_TOO_LARGE",
      "File size exceeds the 20 MB maximum limit."
    );
  }

  if (
    file.buffer.length < PDF_MAGIC_BYTES.length ||
    !file.buffer.subarray(0, PDF_MAGIC_BYTES.length).equals(PDF_MAGIC_BYTES)
  ) {
    throw new AppError(
      400,
      "INVALID_FILE_SIGNATURE",
      "File content does not match a valid PDF signature."
    );
  }
}

export function createStorageService(deps: StorageDependencies = defaultDeps) {
  return {
    async uploadPdf(file: UploadedFileInput): Promise<UploadedPdfResult> {
      const bucket = deps.getBucket();
      const supabase = deps.getClient();

      if (!bucket || !supabase) {
        throw new AppError(
          503,
          "STORAGE_NOT_CONFIGURED",
          "Supabase Storage bucket is not configured."
        );
      }

      validatePdfFile(file);

      const storagePath = buildSafePdfStoragePath();
      const { error } = await supabase.storage
        .from(bucket)
        .upload(storagePath, file.buffer, {
          contentType: "application/pdf",
          upsert: false,
        });

      if (error) {
        console.error("Supabase Storage upload failed:", error.message);
        throw new AppError(
          502,
          "STORAGE_UPLOAD_FAILED",
          "Failed to upload PDF to storage."
        );
      }

      const sha256Checksum = createHash("sha256")
        .update(file.buffer)
        .digest("hex");

      const { data: publicData } = supabase.storage
        .from(bucket)
        .getPublicUrl(storagePath);

      return {
        storagePath,
        publicUrl: publicData.publicUrl,
        originalFileName: path.basename(file.originalname).slice(0, 255),
        mimeType: "application/pdf",
        fileSize: file.size,
        sha256Checksum,
      };
    },

    async listStoredPdfObjects(): Promise<StoredPdfObjectInfo[]> {
      const bucket = deps.getBucket();
      const supabase = deps.getClient();
      if (!bucket || !supabase) {
        throw new AppError(
          503,
          "STORAGE_NOT_CONFIGURED",
          "Supabase Storage bucket is not configured."
        );
      }

      const results: StoredPdfObjectInfo[] = [];

      async function walkPrefix(prefix: string): Promise<void> {
        let offset = 0;
        const limit = 100;
        while (true) {
          const { data, error } = await supabase!.storage
            .from(bucket!)
            .list(prefix, { limit, offset });
          if (error) {
            throw new AppError(
              502,
              "STORAGE_LIST_FAILED",
              "Failed to list stored objects from Supabase Storage."
            );
          }
          if (!data || data.length === 0) {
            break;
          }
          for (const item of data) {
            const fullPath = prefix ? `${prefix}/${item.name}` : item.name;
            // Folders in Supabase Storage list have id === null
            if (item.id === null) {
              await walkPrefix(fullPath);
            } else if (fullPath.endsWith(".pdf")) {
              const metadata = item.metadata as
                | { size?: number; mimetype?: string }
                | null
                | undefined;
              results.push({
                storagePath: fullPath,
                fileSize:
                  typeof metadata?.size === "number" ? metadata.size : undefined,
                mimeType:
                  typeof metadata?.mimetype === "string"
                    ? metadata.mimetype
                    : "application/pdf",
                updatedAt: item.updated_at ?? undefined,
              });
            }
          }
          if (data.length < limit) {
            break;
          }
          offset += limit;
        }
      }

      await walkPrefix("resources");
      return results;
    },

    async downloadObject(storagePath: string): Promise<Buffer> {
      if (!isSafeStoragePath(storagePath)) {
        throw new AppError(400, "INVALID_STORAGE_PATH", "Invalid storage path.");
      }
      const bucket = deps.getBucket();
      const supabase = deps.getClient();
      if (!bucket || !supabase) {
        throw new AppError(
          503,
          "STORAGE_NOT_CONFIGURED",
          "Supabase Storage bucket is not configured."
        );
      }

      const { data, error } = await supabase.storage
        .from(bucket)
        .download(storagePath);

      if (error || !data) {
        throw new AppError(
          404,
          "STORAGE_OBJECT_NOT_FOUND",
          "Stored PDF object not found."
        );
      }

      const arrayBuffer = await data.arrayBuffer();
      return Buffer.from(arrayBuffer);
    },

    async uploadObjectAtPath(
      storagePath: string,
      buffer: Buffer,
      upsert = true
    ): Promise<void> {
      if (!isSafeStoragePath(storagePath)) {
        throw new AppError(400, "INVALID_STORAGE_PATH", "Invalid storage path.");
      }
      const bucket = deps.getBucket();
      const supabase = deps.getClient();
      if (!bucket || !supabase) {
        throw new AppError(
          503,
          "STORAGE_NOT_CONFIGURED",
          "Supabase Storage bucket is not configured."
        );
      }

      const { error } = await supabase.storage
        .from(bucket)
        .upload(storagePath, buffer, {
          contentType: "application/pdf",
          upsert,
        });

      if (error) {
        throw new AppError(
          502,
          "STORAGE_RESTORE_FAILED",
          "Failed to restore PDF object to Supabase Storage."
        );
      }
    },

    async removeStoredFile(filePath: string): Promise<void> {
      if (isExternalUrl(filePath) || !isSafeStoragePath(filePath)) {
        return;
      }

      const bucket = deps.getBucket();
      const supabase = deps.getClient();
      if (!bucket || !supabase) {
        return;
      }

      const { error } = await supabase.storage.from(bucket).remove([filePath]);
      if (error) {
        console.warn("Failed to remove orphaned storage object:", filePath);
      }
    },

    resolvePublicUrl(filePath: string): string | null {
      if (isExternalUrl(filePath)) {
        return filePath;
      }

      const bucket = deps.getBucket();
      const supabase = deps.getClient();
      if (!bucket || !supabase) {
        return null;
      }

      const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
      return data.publicUrl;
    },
  };
}

export const storageService = createStorageService();
export type StorageService = ReturnType<typeof createStorageService>;
