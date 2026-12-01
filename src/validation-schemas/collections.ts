import { z } from "zod";

export const collectionParamsSchema = z.object({
  collectionId: z.coerce
    .number({ error: "Invalid collection ID" })
    .int("Invalid collection ID")
    .positive("Invalid collection ID"),
});

export const collectionBodySchema = z.object({
  title: z
    .string("Title is required")
    .trim()
    .min(1, "Title is required")
    .max(100, "Title must be at most 100 characters"),
});