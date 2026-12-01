import { z } from "zod";
import { ApiError } from "./errors";

function fallbackMessage(issue: z.ZodIssue): string {
  switch (issue.code) {
    case "invalid_type":
      return "Field wajib diisi atau tipe data tidak valid.";
    case "too_small":
      return "Nilai terlalu pendek.";
    case "too_big":
      return "Nilai terlalu panjang.";
    case "invalid_format":
      return "Format nilai tidak valid.";
    default:
      return "Nilai tidak valid.";
  }
}

export function validationErrorFromZod(error: z.ZodError): ApiError {
  const details = error.issues.map((issue) => ({
    field: issue.path.join(".") || "_root",
    code: issue.code.toUpperCase(),
    message: issue.message || fallbackMessage(issue),
  }));

  return new ApiError(
    422,
    "VALIDATION_ERROR",
    "Data yang dikirim tidak valid.",
    details,
  );
}
