import { randomUUID } from "node:crypto";
import { like } from "drizzle-orm";
import request from "supertest";
import { createApp } from "../src/app.ts";
import { db, pool } from "../src/db/index.ts";
import { users } from "../src/db/schema.ts";


export const TEST_EMAIL_SUFFIX = "@test.example.com";

export const DEFAULT_PASSWORD = "password123";

export function createTestApp() {
  return createApp();
}

export function uniqueEmail() {
  return `user-${randomUUID().slice(0, 8)}${TEST_EMAIL_SUFFIX}`;
}


export async function createAuthUser(
  app: ReturnType<typeof createApp>,
  overrides: { email?: string; password?: string } = {},
) {
  const email = overrides.email ?? uniqueEmail();
  const password = overrides.password ?? DEFAULT_PASSWORD;

  const agent = request.agent(app);
  const res = await agent.post("/api/auth/register").send({ email, password });
  if (res.status !== 201) {
    throw new Error(`createAuthUser failed: ${res.status} ${JSON.stringify(res.body)}`);
  }

  return {
    agent,
    email,
    password,
    user: res.body.user as { id: number; email: string; createdAt: string },
  };
}

export type TestAgent = Awaited<ReturnType<typeof createAuthUser>>["agent"];

export async function createCollection(agent: TestAgent, title = "Test deck") {
  const res = await agent.post("/api/collections").send({ title });
  if (res.status !== 201) {
    throw new Error(`createCollection failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body.collection as {
    id: number;
    userId: number;
    title: string;
    cardCount: number;
    createdAt: string;
  };
}

export function getSetCookies(res: request.Response): string[] {
  return (res.headers["set-cookie"] ?? []) as unknown as string[];
}

export async function cleanupTestData() {
  await db.delete(users).where(like(users.email, `%${TEST_EMAIL_SUFFIX}`));
}

export async function closeDb() {
  await pool.end();
}