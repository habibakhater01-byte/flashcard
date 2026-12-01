import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import { Router } from "express";
import type { CookieOptions, Response } from "express";
import jwt from "jsonwebtoken";
import { db } from "../db/index.ts";
import { users } from "../db/schema.ts";
import { isUniqueViolation } from "../lib/dbErrors.ts";
import { env } from "../lib/env.ts";
import { ConflictError, UnauthorizedError } from "../lib/errors.ts";
import { toUserDto } from "../lib/mappers.ts";
import { COOKIE_NAME, checkAuth } from "../middleware/checkAuth.ts";
import { validateBody } from "../middleware/validate.ts";
import { loginSchema, registerSchema } from "../validation-schemas/auth.ts";
import type { JwtPayload } from "../validation-schemas/auth.ts";

const router = Router();

const BASE_COOKIE: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: env.NODE_ENV === "production",
  path: "/",
};
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

// Used when the email doesn't exist so that login takes the same time either way
// (prevents user enumeration through response timing).
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", 10);

const normalizeEmail = (email: string) => email.trim().toLowerCase();

function setAuthCookie(res: Response, user: { id: number; email: string }) {
  const payload: JwtPayload = { userId: user.id, email: user.email };
  const token = jwt.sign(payload, env.JWT_SECRET, { expiresIn: "7d", algorithm: "HS256" });
  res.cookie(COOKIE_NAME, token, { ...BASE_COOKIE, maxAge: SEVEN_DAYS_MS });
}

router.post("/register", validateBody(registerSchema), async (req, res) => {
  const body = req.body as { email: string; password: string };
  const email = normalizeEmail(body.email);

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (existing) throw new ConflictError("Email is already registered");

  const passwordHash = await bcrypt.hash(body.password, 10);

  let user: typeof users.$inferSelect | undefined;
  try {
    [user] = await db.insert(users).values({ email, passwordHash }).returning();
  } catch (err: unknown) {
    // race between the check above and the insert
    if (isUniqueViolation(err)) throw new ConflictError("Email is already registered");
    throw err;
  }

  setAuthCookie(res, user!);
  res.status(201).json({ user: toUserDto(user!) });
});

router.post("/login", validateBody(loginSchema), async (req, res) => {
  const body = req.body as { email: string; password: string };
  const email = normalizeEmail(body.email);

  const [user] = await db.select().from(users).where(eq(users.email, email));
  const valid = await bcrypt.compare(body.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) throw new UnauthorizedError("Invalid email or password");

  setAuthCookie(res, user);
  res.json({ user: toUserDto(user) });
});

router.post("/logout", (_req, res) => {
  res.clearCookie(COOKIE_NAME, BASE_COOKIE);
  res.json({ ok: true });
});

router.get("/me", checkAuth, async (req, res) => {
  const [user] = await db.select().from(users).where(eq(users.id, req.user!.id));
  if (!user) throw new UnauthorizedError("Authentication required");
  res.json({ user: toUserDto(user) });
});

export default router;