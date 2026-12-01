import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import { db, pool } from "./db/index.ts";
import { collections, flashcards, users } from "./db/schema.ts";

const DEMO_EMAIL = "demo@example.com";
const DEMO_PASSWORD = "Demo1234!";

const seedData: Record<string, { front: string; back: string }[]> = {
  "English Vocabulary": [
    { front: "Ephemeral", back: "Lasting for a very short time" },
    { front: "Resilient", back: "Able to recover quickly from difficulties" },
    { front: "Ambiguous", back: "Open to more than one interpretation" },
    { front: "Meticulous", back: "Showing great attention to detail" },
    { front: "Pragmatic", back: "Dealing with things sensibly and realistically" },
  ],
  "JavaScript Basics": [
    { front: "What does `===` check?", back: "Equality of value AND type, with no type coercion" },
    { front: "What is a closure?", back: "A function that remembers the variables from the scope where it was created" },
    { front: "`let` vs `const`?", back: "Both are block-scoped; `const` can't be reassigned" },
    { front: "What does `Promise.all` do?", back: "Waits for all promises to resolve, or rejects as soon as one rejects" },
    { front: "What is the event loop?", back: "The mechanism that runs queued callbacks when the call stack is empty" },
  ],
  "World Capitals": [
    { front: "Egypt", back: "Cairo" },
    { front: "Japan", back: "Tokyo" },
    { front: "Brazil", back: "Brasília" },
    { front: "Canada", back: "Ottawa" },
    { front: "Australia", back: "Canberra" },
  ],
};

async function main() {
 
  await db.delete(users).where(eq(users.email, DEMO_EMAIL));

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const [user] = await db
    .insert(users)
    .values({ email: DEMO_EMAIL, passwordHash })
    .returning({ id: users.id });

  if (!user) throw new Error("Failed to create demo user");

  const createdCollections = await db
    .insert(collections)
    .values(Object.keys(seedData).map((title) => ({ userId: user.id, title })))
    .returning({ id: collections.id, title: collections.title });

  let cardCount = 0;
  for (const collection of createdCollections) {
    const cards = seedData[collection.title] ?? [];
    if (cards.length === 0) continue;

    await db.insert(flashcards).values(
      cards.map((card) => ({
        collectionId: collection.id,
        frontText: card.front,
        backText: card.back,
      })),
    );
    cardCount += cards.length;
  }

  console.log(
    `Seeded user ${DEMO_EMAIL} (password: ${DEMO_PASSWORD}) with ${createdCollections.length} collections and ${cardCount} flashcards.`,
  );
}

try {
  await main();
} catch (error) {
  console.error("Seed failed:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}