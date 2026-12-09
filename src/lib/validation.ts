import type { z } from "zod";

/** Maps Zod issues to `{ "path.to.field": "first message" }` for displaying next to inputs. */
export function fieldErrors(error: z.ZodError | undefined): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!error) return errors;
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    errors[key] ??= issue.message;
  }
  return errors;
}
