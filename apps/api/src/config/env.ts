import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  CORS_ORIGINS: z.string().default("http://localhost:3000"),
  DATABASE_URL: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined))
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const parsed = new URL(val);
          return parsed.protocol === "postgresql:" || parsed.protocol === "postgres:";
        } catch {
          return false;
        }
      },
      { message: "DATABASE_URL must be a valid postgresql:// or postgres:// URL" },
    ),
  SUPABASE_URL: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined))
    .refine((val) => !val || z.string().url().safeParse(val).success, {
      message: "SUPABASE_URL must be a valid URL",
    }),
  SUPABASE_SERVICE_ROLE_KEY: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  SUPABASE_STORAGE_BUCKET: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  YOUTUBE_API_KEY: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  YOUTUBE_CHANNEL_HANDLE: z
    .string()
    .trim()
    .optional()
    .transform((val) =>
      val && val.length > 0 ? val : "@SATENDERGEOTECHUPSC"
    ),
  SENTRY_DSN: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined))
    .refine((val) => !val || z.string().url().safeParse(val).success, {
      message: "SENTRY_DSN must be a valid URL",
    }),
  SENTRY_ENVIRONMENT: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  SENTRY_TRACES_SAMPLE_RATE: z.coerce
    .number()
    .min(0)
    .max(1)
    .default(0.1),
  BACKUP_PROVIDER: z
    .enum(["cloudflare_r2", "s3_compatible"])
    .optional(),
  BACKUP_BUCKET: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  BACKUP_ENDPOINT: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined))
    .refine((val) => !val || z.string().url().safeParse(val).success, {
      message: "BACKUP_ENDPOINT must be a valid URL",
    }),
  BACKUP_REGION: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : "auto")),
  BACKUP_ACCESS_KEY_ID: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  BACKUP_SECRET_ACCESS_KEY: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  BACKUP_RETENTION_DAYS: z.coerce
    .number()
    .int()
    .min(1)
    .max(3650)
    .default(30),
  BACKUP_CRON_SECRET: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment configuration:", parsed.error.flatten());
  process.exit(1);
}

const allowedOrigins = parsed.data.CORS_ORIGINS.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const env = {
  ...parsed.data,
  allowedOrigins,
};
