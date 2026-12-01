import { asc, eq } from "drizzle-orm";
import { Router } from "express";
import { db } from "../db/index.ts";
import { flashcards } from "../db/schema.ts";
import { UnprocessableError } from "../lib/errors.ts";
import { toCardDto } from "../lib/mappers.ts";
import { deleteUploadedFiles, getUploadedFile, uploadCardImages } from "../lib/upload.ts";
import { authorizeCollection, authorizeFlashcard } from "../middleware/authorize.ts";
import { checkAuth } from "../middleware/checkAuth.ts";
import { validateBody, validateParams } from "../middleware/validate.ts";
import { collectionParamsSchema } from "../validation-schemas/collections.ts";
import {
  cardParamsSchema,
  createCardSchema,
  updateCardSchema,
} from "../validation-schemas/flashcards.ts";

// mounted at /api/collections/:collectionId/cards
const router = Router({ mergeParams: true });
router.use(checkAuth);

// Orphaned files are better than a 500 for an operation that already succeeded in the DB.
async function cleanupFiles(files: Array<string | null>) {
  try {
    await deleteUploadedFiles(files);
  } catch (err) {
    console.error("Failed to delete uploaded files:", err);
  }
}

router.get("/", validateParams(collectionParamsSchema), authorizeCollection, async (_req, res) => {
  const cards = await db
    .select()
    .from(flashcards)
    .where(eq(flashcards.collectionId, res.locals.collection.id))
    .orderBy(asc(flashcards.id));
  res.json({ cards: cards.map(toCardDto) });
});


router.post(
  "/",
  uploadCardImages,
  validateParams(collectionParamsSchema),
  authorizeCollection,
  validateBody(createCardSchema),
  async (req, res) => {
    const [card] = await db
      .insert(flashcards)
      .values({
        collectionId: res.locals.collection.id,
        frontText: req.body.frontText,
        backText: req.body.backText,
        frontImagePath: getUploadedFile(req, "frontImage")?.filename ?? null,
        backImagePath: getUploadedFile(req, "backImage")?.filename ?? null,
      })
      .returning();
    res.status(201).json({ card: toCardDto(card!) });
  },
);

router.patch(
  "/:cardId",
  uploadCardImages,
  validateParams(cardParamsSchema),
  authorizeFlashcard,
  validateBody(updateCardSchema),
  async (req, res) => {
    const current = res.locals.card as typeof flashcards.$inferSelect;
    const body = req.body as {
      frontText?: string;
      backText?: string;
      removeFrontImage?: boolean;
      removeBackImage?: boolean;
    };
    const frontFile = getUploadedFile(req, "frontImage");
    const backFile = getUploadedFile(req, "backImage");

    const hasChange =
      body.frontText !== undefined ||
      body.backText !== undefined ||
      body.removeFrontImage ||
      body.removeBackImage ||
      frontFile ||
      backFile;
    if (!hasChange) {
      throw new UnprocessableError("At least one field or image must be provided");
    }

    const changes: Partial<typeof flashcards.$inferInsert> = { updatedAt: new Date() };
    const staleFiles: Array<string | null> = [];

    if (body.frontText !== undefined) changes.frontText = body.frontText;
    if (body.backText !== undefined) changes.backText = body.backText;

    // a newly uploaded file wins over a "remove" flag
    if (frontFile) {
      changes.frontImagePath = frontFile.filename;
      staleFiles.push(current.frontImagePath);
    } else if (body.removeFrontImage) {
      changes.frontImagePath = null;
      staleFiles.push(current.frontImagePath);
    }
    if (backFile) {
      changes.backImagePath = backFile.filename;
      staleFiles.push(current.backImagePath);
    } else if (body.removeBackImage) {
      changes.backImagePath = null;
      staleFiles.push(current.backImagePath);
    }

    const [card] = await db
      .update(flashcards)
      .set(changes)
      .where(eq(flashcards.id, current.id))
      .returning();

    await cleanupFiles(staleFiles); // only after the DB update succeeded
    res.json({ card: toCardDto(card!) });
  },
);

router.delete(
  "/:cardId",
  validateParams(cardParamsSchema),
  authorizeFlashcard,
  async (_req, res) => {
    const card = res.locals.card as typeof flashcards.$inferSelect;
    await db.delete(flashcards).where(eq(flashcards.id, card.id));
    await cleanupFiles([card.frontImagePath, card.backImagePath]);
    res.json({ ok: true });
  },
);

export default router;