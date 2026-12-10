import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_PASSWORD,
  cleanupTestData,
  closeDb,
  createTestApp,
  getSetCookies,
  uniqueEmail,
} from "./helpers.ts";

const app = createTestApp();

beforeEach(async () => {
  await cleanupTestData();
});

afterAll(async () => {
  await cleanupTestData();
  await closeDb();
});

describe("POST /api/auth/login", () => {
  it("logs in with valid credentials", async () => {
    const email = uniqueEmail();
    const register = await request(app)
      .post("/api/auth/register")
      .send({ email, password: DEFAULT_PASSWORD });
    expect(register.status).toBe(201);

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email, password: DEFAULT_PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(register.body.user.id);
    expect(res.body.user.email).toBe(email);
    expect(res.body.user).not.toHaveProperty("passwordHash");
    expect(res.body.user).not.toHaveProperty("password_hash");

    const cookies = getSetCookies(res);
    expect(cookies.some((c) => c.startsWith("flashcards_token="))).toBe(true);
  });

  it("rejects a wrong password", async () => {
    const email = uniqueEmail();
    await request(app).post("/api/auth/register").send({ email, password: DEFAULT_PASSWORD });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email, password: "wrong-password" });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Invalid email or password" });
    expect(res.headers["set-cookie"]).toBeUndefined();
  });

  it("rejects an email that does not exist", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: uniqueEmail(), password: DEFAULT_PASSWORD });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Invalid email or password" });
  });

  it("rejects an invalid payload (malformed email / empty password)", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "not-an-email", password: "" });

    expect(res.status).toBe(422);
    expect(res.body.error).toBe("Invalid request body");
  });
});