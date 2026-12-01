import { z } from "zod";
import { collectionParamsSchema } from "./collections.ts";

const cardText = (label: string) =>
  z
    .string(`${label} is required`)
    .trim()
    .min(1, `${label} is required`)
    .max(2000, `${label} must be at most 2000 characters`);

const booleanFlag = z.union([
  z.boolean(),
  z.enum(["true", "false"]).transform((v) => v === "true"),
]);

export const cardParamsSchema = collectionParamsSchema.extend({
  cardId: z.coerce
    .number({ error: "Invalid card ID" })
    .int("Invalid card ID")
    .positive("Invalid card ID"),
});

export const createCardSchema = z.object({
  frontText: cardText("Front text"),
  backText: cardText("Back text"),
});

export const updateCardSchema = z.object({
  frontText: cardText("Front text").optional(),
  backText: cardText("Back text").optional(),
  removeFrontImage: booleanFlag.optional(),
  removeBackImage: booleanFlag.optional(),
});