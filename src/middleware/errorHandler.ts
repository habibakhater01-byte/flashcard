import type { ErrorRequestHandler } from "express";
import multer from "multer";
import { ApplicationError } from "../lib/errors.ts";
import { MAX_IMAGE_SIZE, cleanupRequestFiles } from "../lib/upload.ts";

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  void cleanupRequestFiles(req);

  if (err instanceof ApplicationError) {
    res.status(err.status).json({
      error: err.message,
      ...(err.details !== undefined && { details: err.details }),
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? `Image file exceeds ${MAX_IMAGE_SIZE / 1024 / 1024}MB limit`
        : err.message;
    res.status(400).json({ error: message });
    return;
  }

  if (err?.type === "entity.parse.failed") {
    res.status(400).json({ error: "Invalid JSON body" });
    return;
  }

  if (typeof err?.status === "number" && err.status < 500 && err.expose) {
    res.status(err.status).json({ error: err.message });
    return;
  }

  console.error(err);
  res.status(500).json({ error: "Internal server error" });
};