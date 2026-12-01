import type { RequestHandler } from "express";
import { z } from "zod";
import { UnprocessableError } from "../lib/errors.ts";

export function validateBody(schema: z.ZodType): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse({ ...req.body });
    if (!result.success) {
      return next(new UnprocessableError("Invalid request body", z.treeifyError(result.error)));
    }
    req.body = result.data;
    next();
  };
}

export function validateParams(schema: z.ZodType): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      return next(
        new UnprocessableError("Invalid route parameters", z.treeifyError(result.error)),
      );
    }
    next();
  };
}