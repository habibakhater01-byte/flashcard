import type { InferSelectModel } from "drizzle-orm";
import type { collections, flashcards, users } from "../db/schema.ts";

type User = InferSelectModel<typeof users>;
type Collection = InferSelectModel<typeof collections>;
type Flashcard = InferSelectModel<typeof flashcards>;

const imageUrl = (filename: string | null) => (filename ? `/uploads/${filename}` : null);

export const toUserDto = (u: User) => ({
  id: u.id,
  email: u.email,
  createdAt: u.createdAt.toISOString(),
});

export const toCollectionDto = (c: Collection, cardCount: number) => ({
  id: c.id,
  userId: c.userId,
  title: c.title,
  cardCount,
  createdAt: c.createdAt.toISOString(),
});

export const toCardDto = (c: Flashcard) => ({
  id: c.id,
  collectionId: c.collectionId,
  frontText: c.frontText,
  frontImageUrl: imageUrl(c.frontImagePath),
  backText: c.backText,
  backImageUrl: imageUrl(c.backImagePath),
  createdAt: c.createdAt.toISOString(),
  updatedAt: c.updatedAt.toISOString(),
});