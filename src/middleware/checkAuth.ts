import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { env } from "../lib/env.ts";
import { UnauthorizedError } from "../lib/errors.ts";
import { jwtPayloadSchema } from "../validation-schemas/auth.ts";

export const COOKIE_NAME = "flashcards_token";

export const checkAuth: RequestHandler = (req, _res, next) => {
  const token = req.cookies?.[COOKIE_NAME];
  if (typeof token !== "string" || !token) {
    return next(new UnauthorizedError("Authentication required"));
  }

  try {
    const payload = jwtPayloadSchema.parse(jwt.verify(token, env.JWT_SECRET));
    req.user = { id: payload.userId, email: payload.email };
    next();
  } catch {
    next(new UnauthorizedError("Authentication required"));
  }
};