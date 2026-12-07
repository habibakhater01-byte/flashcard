import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  StudyFinishPayload,
} from "./shared/types.ts";

export function attachSocketServer(httpServer: HttpServer) {
  const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer);

  const sendPresence = () => {
    io.emit("study:presence", { count: io.sockets.sockets.size });
  };

  io.on("connection", (socket) => {
    // someone joined: everyone gets the new count
    sendPresence();

    // someone finished a test
    socket.on("study:finish", (payload: unknown) => {
      const data = payload as Partial<StudyFinishPayload> | null;

      // accuracy must be a finite number and collectionTitle a string, otherwise ignore
      if (!data || typeof data.accuracy !== "number" || !Number.isFinite(data.accuracy)) return;
      if (typeof data.collectionTitle !== "string") return;

      const accuracy = Math.round(Math.min(100, Math.max(0, data.accuracy)));
      const title = data.collectionTitle.trim().slice(0, 80) || "a deck";

      // broadcast = everyone except the sender
      socket.broadcast.emit("study:activity", {
        text: `A student finished ${title} (${accuracy}% accuracy)`,
      });
    });

    // someone left: update the count for the rest
    socket.on("disconnect", sendPresence);
  });

  return io;
}