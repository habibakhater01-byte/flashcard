import type { Request } from "express";
import multer from "multer";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { BadRequestError } from "./errors.ts";

export const UPLOADS_DIR = path.resolve(process.cwd(), "uploads");
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdir(UPLOADS_DIR, { recursive: true }).then(
      () => cb(null, UPLOADS_DIR),
      (err) => cb(err, UPLOADS_DIR),
    );
  },
  filename: (_req, file, cb) => {
    cb(null, `${randomUUID()}${EXTENSIONS[file.mimetype] ?? ""}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_IMAGE_SIZE, files: 2 },
  fileFilter: (_req, file, cb) => {
    if (EXTENSIONS[file.mimetype]) cb(null, true);
    else cb(new BadRequestError("Only JPEG, PNG, WebP, or GIF images are allowed"));
  },
});

export const uploadCardImages = upload.fields([
  { name: "frontImage", maxCount: 1 },
  { name: "backImage", maxCount: 1 },
]);

type UploadedFiles = Record<string, Express.Multer.File[]> | undefined;

export function getUploadedFile(req: Request, field: string) {
  return (req.files as UploadedFiles)?.[field]?.[0];
}

/** Delete one stored image by filename. Never throws. */
export async function deleteUploadedFile(filename: string | null | undefined) {
  if (!filename) return;
  try {
    await fs.unlink(path.join(UPLOADS_DIR, path.basename(filename)));
  } catch {
    /* already gone */
  }
}

export async function deleteUploadedFiles(filenames: Array<string | null | undefined>) {
  await Promise.all(filenames.map(deleteUploadedFile));
}

/** Remove files multer stored for a request (used when the request fails). */
export async function cleanupRequestFiles(req: Request) {
  const files = req.files;
  if (!files || Array.isArray(files)) return;
  await deleteUploadedFiles(Object.values(files).flat().map((f) => f.filename));
}