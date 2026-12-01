import { createApp } from "./app.ts";
import { env } from "./lib/env.ts";

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`Flashcards server running at http://localhost:${env.PORT}`);
});
