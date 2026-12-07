import { createServer } from "node:http";
import { createApp } from "./app.ts";
import { env } from "./lib/env.ts";
import { attachSocketServer } from "./ws.ts";

const app = createApp();
const httpServer = createServer(app);

// attach Socket.IO to the same server
attachSocketServer(httpServer);

httpServer.listen(env.PORT, () => {
  console.log(`Flashcards server running at http://localhost:${env.PORT}`);
});