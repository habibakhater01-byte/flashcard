import { z } from "zod";

const email = z.string().trim().toLowerCase().pipe(z.email("Invalid email address"));

export const registerSchema = z.object({
  email,
  password: z
    .string("Password is required")
    .min(6, "Password must be at least 6 characters")
    .max(128, "Password must be at most 128 characters"),
});

export const loginSchema = z.object({
  email,
  password: z
    .string("Password is required")
    .min(1, "Password is required")
    .max(128, "Password must be at most 128 characters"),
});

export const jwtPayloadSchema = z.object({
  userId: z.number().int().positive(),
  email: z.string(),
});

export type JwtPayload = z.infer<typeof jwtPayloadSchema>;
