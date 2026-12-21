import type { EnquiryStatus } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import {
  enquiryService,
  type EnquiryService,
  type SubmitEnquiryInput,
} from "../services/enquiry.service";

export function createEnquiryController(
  service: EnquiryService = enquiryService
) {
  return {
    async submit(req: Request, res: Response, next: NextFunction) {
      try {
        const result = await service.submitEnquiry(
          req.body as SubmitEnquiryInput
        );
        res.status(201).json({
          success: true,
          data: result,
        });
      } catch (error) {
        next(error);
      }
    },

    async listAdmin(req: Request, res: Response, next: NextFunction) {
      try {
        const query = req.query as Record<string, unknown>;
        const data = await service.listAdminEnquiries({
          page: Number(query.page ?? 1),
          limit: Number(query.limit ?? 12),
          status: query.status as EnquiryStatus | undefined,
          q: query.q as string | undefined,
        });
        res.status(200).json({ success: true, data });
      } catch (error) {
        next(error);
      }
    },

    async updateStatus(req: Request, res: Response, next: NextFunction) {
      try {
        const { status } = req.body as { status: EnquiryStatus };
        const updated = await service.updateEnquiryStatus(
          String(req.params.id),
          status
        );
        res.status(200).json({ success: true, data: updated });
      } catch (error) {
        next(error);
      }
    },
  };
}
