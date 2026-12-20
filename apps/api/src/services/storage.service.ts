import { randomUUID } from "node:crypto";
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

      const { data: publicData } = supabase.storage
        .from(bucket)
        .getPublicUrl(storagePath);

      return {
        storagePath,
        publicUrl: publicData.publicUrl,
        originalFileName: path.basename(file.originalname).slice(0, 255),
        mimeType: "application/pdf",
        fileSize: file.size,
      };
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
