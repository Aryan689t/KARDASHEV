import { EnquiryStatus } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema } from "./common.validators";

export const submitEnquiryBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your full name (at least 2 characters).")
    .max(150, "Name must be at most 150 characters."),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .max(255, "Email must be at most 255 characters."),
  phone: z
    .string()
    .trim()
    .max(30, "Phone number must be at most 30 characters.")
    .optional()
    .nullable(),
  subject: z
    .string()
    .trim()
    .min(3, "Please enter a subject (at least 3 characters).")
    .max(255, "Subject must be at most 255 characters."),
  message: z
    .string()
    .trim()
    .min(10, "Please enter a message (at least 10 characters).")
    .max(5000, "Message must be at most 5000 characters."),
  // Hidden honeypot field; non-empty values indicate automated bot submissions
  website: z.string().max(255).optional(),
});

export const listAdminEnquiriesQuerySchema = paginationQuerySchema.extend({
  status: z.nativeEnum(EnquiryStatus).optional(),
  q: z.string().trim().max(200).optional(),
});

export const updateEnquiryStatusBodySchema = z.object({
  status: z.nativeEnum(EnquiryStatus),
});
