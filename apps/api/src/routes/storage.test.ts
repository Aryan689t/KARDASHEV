import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import express from "express";
import request from "supertest";
import {
  createAuthenticateMiddleware,
  type AuthDependencies,
} from "../middleware/authenticate";
import { errorHandler } from "../middleware/errorHandler";
import { notFoundHandler } from "../middleware/notFoundHandler";
import type { ResourceService } from "../services/resource.service";
import {
  createStorageService,
  MAX_PDF_UPLOAD_BYTES,
} from "../services/storage.service";
import { createResourceRouter } from "./resource.routes";

function createUploadTestApp(options: { bucket?: string }) {
  const uploadedPaths: string[] = [];

  const mockSupabase = {
    storage: {
      from(bucketName: string) {
        assert.equal(bucketName, options.bucket);
        return {
          async upload(path: string) {
            uploadedPaths.push(path);
            return { data: { path }, error: null };
          },
          getPublicUrl(path: string) {
            return {
              data: {
                publicUrl: `https://example.supabase.co/storage/v1/object/public/${bucketName}/${path}`,
              },
            };
          },
          async remove() {
            return { data: [], error: null };
          },
        };
      },
    },
  } as unknown as SupabaseClient;

  const authDeps: AuthDependencies = {
    async verifyToken(token) {
      if (token === "educator-token") {
        return { id: "11111111-1111-4111-8111-111111111111" };
      }
      if (token === "inactive-token") {
        return { id: "22222222-2222-4222-8222-222222222222" };
      }
      return null;
    },
    async findProfile(userId) {
      if (userId === "11111111-1111-4111-8111-111111111111") {
        return {
          id: userId,
          fullName: "Satender",
          role: "educator",
          isActive: true,
        };
      }
      if (userId === "22222222-2222-4222-8222-222222222222") {
        return {
          id: userId,
          fullName: "Inactive",
          role: "educator",
          isActive: false,
        };
      }
      return null;
    },
  };

  const storage = createStorageService({
    getClient: () => (options.bucket ? mockSupabase : null),
    getBucket: () => options.bucket,
  });

  const app = express();
  const auth = createAuthenticateMiddleware(authDeps);
  app.use(
    "/api/v1/resources",
    createResourceRouter({} as ResourceService, auth, storage)
  );
  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, uploadedPaths };
}

describe("PDF Storage Upload Endpoint (POST /api/v1/resources/upload)", () => {
  const { app, uploadedPaths } = createUploadTestApp({
    bucket: "study-resources",
  });
  const { app: unconfiguredApp } = createUploadTestApp({
    bucket: undefined,
  });

  it("rejects unauthenticated uploads (401)", async () => {
    const res = await request(app)
      .post("/api/v1/resources/upload")
      .attach("file", Buffer.from("%PDF-1.4\ntest"), "notes.pdf");
    assert.equal(res.status, 401);
  });

  it("rejects inactive/unauthorized accounts (403)", async () => {
    const res = await request(app)
      .post("/api/v1/resources/upload")
      .set("Authorization", "Bearer inactive-token")
      .attach("file", Buffer.from("%PDF-1.4\ntest"), "notes.pdf");
    assert.equal(res.status, 403);
    assert.equal(res.body.error.code, "ACCOUNT_INACTIVE");
  });

  it("returns 503 STORAGE_NOT_CONFIGURED when bucket is missing", async () => {
    const res = await request(unconfiguredApp)
      .post("/api/v1/resources/upload")
      .set("Authorization", "Bearer educator-token")
      .attach("file", Buffer.from("%PDF-1.4\ntest"), "notes.pdf");
    assert.equal(res.status, 503);
    assert.equal(res.body.error.code, "STORAGE_NOT_CONFIGURED");
  });

  it("rejects non-PDF file extensions and MIME types (400)", async () => {
    const res = await request(app)
      .post("/api/v1/resources/upload")
      .set("Authorization", "Bearer educator-token")
      .attach("file", Buffer.from("plain text"), {
        filename: "notes.txt",
        contentType: "text/plain",
      });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, "INVALID_FILE_TYPE");
  });

  it("rejects spoofed .pdf file with invalid magic bytes (400)", async () => {
    const res = await request(app)
      .post("/api/v1/resources/upload")
      .set("Authorization", "Bearer educator-token")
      .attach("file", Buffer.from("<html>not a pdf</html>"), {
        filename: "fake.pdf",
        contentType: "application/pdf",
      });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, "INVALID_FILE_SIGNATURE");
  });

  it("rejects files larger than 20 MB (413)", async () => {
    const oversized = Buffer.alloc(MAX_PDF_UPLOAD_BYTES + 1024, 0x20);
    Buffer.from("%PDF-1.4\n").copy(oversized, 0);

    const res = await request(app)
      .post("/api/v1/resources/upload")
      .set("Authorization", "Bearer educator-token")
      .attach("file", oversized, {
        filename: "huge.pdf",
        contentType: "application/pdf",
      });
    assert.equal(res.status, 413);
    assert.equal(res.body.error.code, "PAYLOAD_TOO_LARGE");
  });

  it("uploads valid PDF with safe UUID storage path and returns metadata (201)", async () => {
    const validPdf = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF");
    const res = await request(app)
      .post("/api/v1/resources/upload")
      .set("Authorization", "Bearer educator-token")
      .attach("file", validPdf, {
        filename: "../../unsafe name (2026).pdf",
        contentType: "application/pdf",
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.match(
      res.body.data.storagePath,
      /^resources\/\d{4}\/\d{2}\/[0-9a-f-]+\.pdf$/
    );
    assert.ok(!res.body.data.storagePath.includes("unsafe"));
    assert.equal(res.body.data.mimeType, "application/pdf");
    assert.equal(res.body.data.fileSize, validPdf.length);
    assert.ok(
      res.body.data.publicUrl.startsWith(
        "https://example.supabase.co/storage/v1/object/public/study-resources/"
      )
    );
    assert.equal(uploadedPaths.length, 1);
  });
});
