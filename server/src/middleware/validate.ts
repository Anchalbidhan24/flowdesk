import type { z } from "zod";
import { AppError } from "./error.js";

export function parseWithSchema<T extends z.ZodTypeAny>(
  schema: T,
  input: unknown
): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new AppError(
      400,
      result.error.issues[0]?.message ?? "Validation failed.",
      "VALIDATION_ERROR"
    );
  }
  return result.data;
}
