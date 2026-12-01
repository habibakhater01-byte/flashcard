import path from "node:path";
import cookieParser from "cookie-parser";
import express, { type Express } from "express";
import { NotFoundError } from "./lib/errors.ts";
import { errorHandler } from "./middleware/errorHandler.ts";
import authRoutes from "./routes/auth.routes.ts";
import collectionsRoutes from "./routes/collections.routes.ts";
import flashcardsRoutes from "./routes/flashcards.routes.ts";

export function createApp(): Express {
  const app = express();

  app.use(express.json());
  app.use(cookieParser());

  app.use((req, _res, next) => {
    console.log(new Date().toLocaleString(), req.method, req.url);
    next();
  });

  app.use("/uploads", express.static(path.resolve(process.cwd(), "uploads")));
  app.use(express.static(path.resolve(process.cwd(), "public")));

  app.use("/api/auth", authRoutes);
  app.use("/api/collections/:collectionId/cards", flashcardsRoutes);
  app.use("/api/collections", collectionsRoutes);
  app.use("/api", (_req, _res, next) => next(new NotFoundError("Route not found")));

  app.use(errorHandler);

  return app;
}
