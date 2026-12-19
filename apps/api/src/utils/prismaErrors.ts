import { Prisma } from "@prisma/client";
import { AppError } from "../middleware/errorHandler";

export function isPrismaKnownError(
  error: unknown,
  code: string
): error is Prisma.PrismaClientKnownRequestError {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === code
  );
}

export function mapPrismaError(
  error: unknown,
  messages: {
    unique?: string;
    foreignKey?: string;
    notFound?: string;
  }
): never {
  if (isPrismaKnownError(error, "P2002")) {
    throw new AppError(
      409,
      "CONFLICT",
      messages.unique ?? "A record with this unique value already exists."
    );
  }
  if (isPrismaKnownError(error, "P2003")) {
    throw new AppError(
      409,
      "REFERENCE_CONFLICT",
      messages.foreignKey ??
        "Operation cannot complete because this record is still referenced."
    );
  }
  if (isPrismaKnownError(error, "P2025")) {
    throw new AppError(
      404,
      "NOT_FOUND",
      messages.notFound ?? "Requested record was not found."
    );
  }
  throw error;
}
