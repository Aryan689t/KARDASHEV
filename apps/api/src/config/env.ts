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
