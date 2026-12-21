import type { EnquiryStatus, Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";
import { AppError } from "../middleware/errorHandler";

export interface SubmitEnquiryInput {
  name: string;
  email: string;
  phone?: string | null;
  subject: string;
  message: string;
  website?: string;
}

export interface ListAdminEnquiriesOptions {
  page: number;
  limit: number;
  status?: EnquiryStatus;
  q?: string;
}

export const enquiryService = {
  async submitEnquiry(input: SubmitEnquiryInput) {
    // Honeypot check: silently accept bot submissions without persisting
    if (input.website && input.website.trim().length > 0) {
      return { accepted: true };
    }

    const created = await prisma.enquiry.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone?.trim() ? input.phone.trim() : null,
        subject: input.subject,
        message: input.message,
        status: "new",
      },
      select: {
        id: true,
        createdAt: true,
      },
    });

    return {
      accepted: true,
      id: created.id,
      createdAt: created.createdAt,
    };
  },

  async listAdminEnquiries(options: ListAdminEnquiriesOptions) {
    const where: Prisma.EnquiryWhereInput = {
      ...(options.status ? { status: options.status } : {}),
      ...(options.q
        ? {
            OR: [
              { name: { contains: options.q, mode: "insensitive" } },
              { email: { contains: options.q, mode: "insensitive" } },
              { subject: { contains: options.q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.enquiry.count({ where }),
      prisma.enquiry.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (options.page - 1) * options.limit,
        take: options.limit,
      }),
    ]);

    return {
      items,
      pagination: {
        page: options.page,
        limit: options.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / options.limit)),
      },
    };
  },

  async updateEnquiryStatus(id: string, status: EnquiryStatus) {
    const existing = await prisma.enquiry.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new AppError(404, "ENQUIRY_NOT_FOUND", "Enquiry not found.");
    }

    return prisma.enquiry.update({
      where: { id },
      data: { status },
    });
  },
};

export type EnquiryService = typeof enquiryService;
