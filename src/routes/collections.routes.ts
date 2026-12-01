import { count, desc, eq } from "drizzle-orm";
import { Router } from "express";
import { db } from "../db/index.ts";
import { collections, flashcards } from "../db/schema.ts";
import { isUniqueViolation } from "../lib/dbErrors.ts";
import { ConflictError } from "../lib/errors.ts";
import { toCollectionDto } from "../lib/mappers.ts";
import { deleteUploadedFiles } from "../lib/upload.ts";
import { authorizeCollection } from "../middleware/authorize.ts";
import { checkAuth } from "../middleware/checkAuth.ts";
import { validateBody, validateParams } from "../middleware/validate.ts";
import { collectionBodySchema, collectionParamsSchema } from "../validation-schemas/collections.ts";

const router = Router();
router.use(checkAuth);

const DUPLICATE_TITLE = "You already have a collection with this title";

async function countCards(collectionId: number) {
  const [row] = await db
    .select({ n: count() })
    .from(flashcards)
    .where(eq(flashcards.collectionId, collectionId));
  return row?.n ?? 0;
}

// Orphaned files are better than a 500 for an operation that already succeeded in the DB.
async function cleanupFiles(files: Array<string | null>) {
  try {
    await deleteUploadedFiles(files);
  } catch (err) {
    console.error("Failed to delete uploaded files:", err);
  }
}

router.get("/", async (req, res) => {
  const rows = await db
    .select({ collection: collections, cardCount: count(flashcards.id) })
    .from(collections)
    .leftJoin(flashcards, eq(flashcards.collectionId, collections.id))
    .where(eq(collections.userId, req.user!.id))
    .groupBy(collections.id)
    .orderBy(desc(collections.createdAt), desc(collections.id));

  res.json({ collections: rows.map((r) => toCollectionDto(r.collection, r.cardCount)) });
});

router.post("/", validateBody(collectionBodySchema), async (req, res) => {
  let collection: typeof collections.$inferSelect | undefined;
  try {
    [collection] = await db
      .insert(collections)
      .values({ userId: req.user!.id, title: req.body.title })
      .returning();
  } catch (err: unknown) {
    if (isUniqueViolation(err)) throw new ConflictError(DUPLICATE_TITLE);
    throw err;
  }
  res.status(201).json({ collection: toCollectionDto(collection!, 0) });
});

router.get(
  "/:collectionId",
  validateParams(collectionParamsSchema),
  authorizeCollection,
  async (_req, res) => {
    const collection = res.locals.collection;
    res.json({ collection: toCollectionDto(collection, await countCards(collection.id)) });
  },
);

router.patch(
  "/:collectionId",
  validateParams(collectionParamsSchema),
  authorizeCollection,
  validateBody(collectionBodySchema),
  async (req, res) => {
    let updated: typeof collections.$inferSelect | undefined;
    try {
      [updated] = await db
        .update(collections)
        .set({ title: req.body.title, updatedAt: new Date() })
        .where(eq(collections.id, res.locals.collection.id))
        .returning();
    } catch (err: unknown) {
      if (isUniqueViolation(err)) throw new ConflictError(DUPLICATE_TITLE);
      throw err;
    }
    res.json({ collection: toCollectionDto(updated!, await countCards(updated!.id)) });
  },
);

router.delete(
  "/:collectionId",
  validateParams(collectionParamsSchema),
  authorizeCollection,
  async (_req, res) => {
    const id: number = res.locals.collection.id;

    const cards = await db
      .select({ front: flashcards.frontImagePath, back: flashcards.backImagePath })
      .from(flashcards)
      .where(eq(flashcards.collectionId, id));

    await db.delete(collections).where(eq(collections.id, id)); // cascades to flashcards
    await cleanupFiles(cards.flatMap((c) => [c.front, c.back]));

    res.json({ ok: true });
  },
);

export default router;