import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  cleanupTestData,
  closeDb,
  createAuthUser,
  createCollection,
  createTestApp,
} from "./helpers.ts";

const app = createTestApp();

beforeEach(async () => {
  await cleanupTestData();
});

afterAll(async () => {
  await cleanupTestData();
  await closeDb();
});

describe("GET /api/collections (visibility)", () => {
  it("shows each user only their own collections", async () => {
    const userA = await createAuthUser(app);
    const userB = await createAuthUser(app);

    const collectionA = await createCollection(userA.agent, "User A deck");
    const collectionB = await createCollection(userB.agent, "User B deck");

    const resA = await userA.agent.get("/api/collections");
    expect(resA.status).toBe(200);
    expect(resA.body.collections).toHaveLength(1);
    expect(resA.body.collections[0]).toMatchObject({
      id: collectionA.id,
      userId: userA.user.id,
      title: "User A deck",
      cardCount: 0,
    });

    const resB = await userB.agent.get("/api/collections");
    expect(resB.status).toBe(200);
    expect(resB.body.collections).toHaveLength(1);
    expect(resB.body.collections[0]).toMatchObject({
      id: collectionB.id,
      userId: userB.user.id,
      title: "User B deck",
      cardCount: 0,
    });
  });
});

describe("POST /api/collections", () => {
  it("rejects an unauthenticated user", async () => {
    const res = await request(app).post("/api/collections").send({ title: "No cookie" });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Authentication required" });
  });

  it("creates a collection for an authenticated user", async () => {
    const { agent, user } = await createAuthUser(app);

    const res = await agent.post("/api/collections").send({ title: "Organic Chemistry" });

    expect(res.status).toBe(201);
    expect(res.body.collection).toMatchObject({
      userId: user.id,
      title: "Organic Chemistry",
      cardCount: 0,
    });
    expect(typeof res.body.collection.id).toBe("number");
  });
});

describe("DELETE /api/collections/:collectionId", () => {
  it("does not let another user delete the collection", async () => {
    const owner = await createAuthUser(app);
    const intruder = await createAuthUser(app);
    const collection = await createCollection(owner.agent);

    const res = await intruder.agent.delete(`/api/collections/${collection.id}`);
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Collection not found" });

    const stillThere = await owner.agent.get(`/api/collections/${collection.id}`);
    expect(stillThere.status).toBe(200);
    expect(stillThere.body.collection.id).toBe(collection.id);
  });

  it("lets the owner delete the collection", async () => {
    const owner = await createAuthUser(app);
    const collection = await createCollection(owner.agent);

    const res = await owner.agent.delete(`/api/collections/${collection.id}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });

    const getRes = await owner.agent.get(`/api/collections/${collection.id}`);
    expect(getRes.status).toBe(404);

    const list = await owner.agent.get("/api/collections");
    expect(list.status).toBe(200);
    expect(list.body.collections.map((c: { id: number }) => c.id)).not.toContain(collection.id);
  });
});