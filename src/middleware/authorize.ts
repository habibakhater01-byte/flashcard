import type { RequestHandler } from "express";
import { requireOwnedCollection, requireOwnedFlashcard } from "../lib/ownership.ts";

export const authorizeCollection: RequestHandler = async (req, res, next) => {
  res.locals.collection = await requireOwnedCollection(
    Number(req.params.collectionId),
    req.user!.id,
  );
  next();
};

export const authorizeFlashcard: RequestHandler = async (req, res, next) => {
  const { collection, card } = await requireOwnedFlashcard(
    Number(req.params.collectionId),
    Number(req.params.cardId),
    req.user!.id,
  );
  res.locals.collection = collection;
  res.locals.card = card;
  next();
};
