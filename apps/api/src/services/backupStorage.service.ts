import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { env } from "../config/env";
import { AppError } from "../middleware/errorHandler";

export interface BackupStorageAdapter {
  isConfigured(): boolean;
  getProviderName(): string;
  uploadObject(
    key: string,
    body: Buffer,
    contentType: string,
    metadata?: Record<string, string>
  ): Promise<void>;
  downloadObject(key: string): Promise<Buffer>;
  deleteObject(key: string): Promise<void>;
}

let cachedClient: S3Client | null = null;

function getS3Client(): S3Client | null {
  if (
    !env.BACKUP_PROVIDER ||
    !env.BACKUP_BUCKET ||
    !env.BACKUP_ENDPOINT ||
    !env.BACKUP_ACCESS_KEY_ID ||
    !env.BACKUP_SECRET_ACCESS_KEY
  ) {
    return null;
  }

  if (!cachedClient) {
    cachedClient = new S3Client({
      region: env.BACKUP_REGION,
      endpoint: env.BACKUP_ENDPOINT,
      forcePathStyle: true,
      credentials: {
        accessKeyId: env.BACKUP_ACCESS_KEY_ID,
        secretAccessKey: env.BACKUP_SECRET_ACCESS_KEY,
      },
    });
  }

  return cachedClient;
}

export const backupStorageService: BackupStorageAdapter = {
  isConfigured(): boolean {
    return Boolean(
      env.BACKUP_PROVIDER &&
        env.BACKUP_BUCKET &&
        env.BACKUP_ENDPOINT &&
        env.BACKUP_ACCESS_KEY_ID &&
        env.BACKUP_SECRET_ACCESS_KEY
    );
  },

  getProviderName(): string {
    return env.BACKUP_PROVIDER ?? "unconfigured";
  },

  async uploadObject(
    key: string,
    body: Buffer,
    contentType: string,
    metadata?: Record<string, string>
  ): Promise<void> {
    const client = getS3Client();
    if (!client || !env.BACKUP_BUCKET) {
      throw new AppError(
        503,
        "BACKUP_NOT_CONFIGURED",
        "Independent backup storage is not configured."
      );
    }

    await client.send(
      new PutObjectCommand({
        Bucket: env.BACKUP_BUCKET,
        Key: key,
        Body: body,
        ContentType: contentType,
        Metadata: metadata,
      })
    );
  },

  async downloadObject(key: string): Promise<Buffer> {
    const client = getS3Client();
    if (!client || !env.BACKUP_BUCKET) {
      throw new AppError(
        503,
        "BACKUP_NOT_CONFIGURED",
        "Independent backup storage is not configured."
      );
    }

    const response = await client.send(
      new GetObjectCommand({
        Bucket: env.BACKUP_BUCKET,
        Key: key,
      })
    );

    if (!response.Body) {
      throw new AppError(
        404,
        "BACKUP_OBJECT_NOT_FOUND",
        "Backup object body is empty."
      );
    }

    const bytes = await response.Body.transformToByteArray();
    return Buffer.from(bytes);
  },

  async deleteObject(key: string): Promise<void> {
    const client = getS3Client();
    if (!client || !env.BACKUP_BUCKET) {
      return;
    }

    await client.send(
      new DeleteObjectCommand({
        Bucket: env.BACKUP_BUCKET,
        Key: key,
      })
    );
  },
};
