import "dotenv/config";
import http from "http";
import crypto from "crypto";
import express from "express";
import cors from "cors";
import { Server } from "socket.io";

const PORT = process.env.PORT || 5000;

// One origin, or several separated by commas (e.g. localhost + deployed site)
const clientOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const corsOrigin = clientOrigins.length === 1 ? clientOrigins[0] : clientOrigins;

// ---------------------------------------------------------------------------
// Chat configuration
// ---------------------------------------------------------------------------
const ROOMS = ["General", "Tech Support"];
const MAX_NAME_LENGTH = 20;
const MAX_TEXT_LENGTH = 500;
const MAX_HISTORY = 50;

// In-memory history so a client that joins (or switches back to) a room sees
// the recent conversation. It resets whenever the server restarts.
const history = Object.fromEntries(ROOMS.map((room) => [room, []]));

// ---------------------------------------------------------------------------
// Express (HTTP) + Socket.io (WebSocket) on the same server
// ---------------------------------------------------------------------------
const app = express();
app.use(cors({ origin: corsOrigin, methods: ["GET", "POST"] }));

app.get("/", (_req, res) => {
  res.json({ status: "ok", service: "socket.io chat server", rooms: ROOMS });
});

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: corsOrigin, methods: ["GET", "POST"] },
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const cleanString = (value, maxLength) =>
  typeof value === "string" ? value.trim().slice(0, maxLength) : "";

const isValidRoom = (room) => typeof room === "string" && ROOMS.includes(room);

function remember(room, message) {
  history[room].push(message);
  if (history[room].length > MAX_HISTORY) history[room].shift();
}

function announce(room, text) {
  const message = {
    id: crypto.randomUUID(),
    type: "system",
    text,
    room,
    timestamp: Date.now(),
  };
  remember(room, message);
  io.to(room).emit("receive_message", message);
}

// ---------------------------------------------------------------------------
// Socket events
// ---------------------------------------------------------------------------
io.on("connection", (socket) => {
  // Phase 1: log a successful client handshake
  console.log(`Client connected: ${socket.id}`);

  // Phase 3: tell the client which rooms exist
  socket.emit("rooms", ROOMS);

  // Phase 2 + 3: identify the user and place them in exactly one room
  socket.on("join_room", (payload) => {
    const username = cleanString(payload?.username, MAX_NAME_LENGTH);
    const room = payload?.room;
    if (!username || !isValidRoom(room)) return;

    const previousRoom = socket.data.room;
    const alreadyThere = previousRoom === room;

    if (previousRoom && !alreadyThere) {
      socket.leave(previousRoom);
      socket.to(previousRoom).emit("user_typing", {
        username: socket.data.username,
        room: previousRoom,
        isTyping: false,
      });
      announce(previousRoom, `${socket.data.username} left`);
    }

    socket.data.username = username;
    socket.data.room = room;
    socket.join(room);

    // Send the room's recent history to this client only
    socket.emit("room_history", { room, messages: history[room] });

    if (!alreadyThere) announce(room, `${username} joined`);
    console.log(`${username} (${socket.id}) joined "${room}"`);
  });

  // Phase 1 + 2 + 3: receive a message and deliver it to the sender's room only
  socket.on("send_message", (payload) => {
    const { username, room } = socket.data;
    if (!username || !isValidRoom(room)) return;

    const text = cleanString(payload?.text, MAX_TEXT_LENGTH);
    if (!text) return;
    if (payload?.room !== undefined && payload.room !== room) return;

    const message = {
      id: crypto.randomUUID(),
      type: "user",
      username,
      text,
      room,
      timestamp: Date.now(),
    };
    remember(room, message);
    io.to(room).emit("receive_message", message);
  });

  // Phase 2 + 3: typing indicator for everyone in the room EXCEPT the sender
  socket.on("typing", (payload) => {
    const { username, room } = socket.data;
    if (!username || !isValidRoom(room)) return;

    socket.to(room).emit("user_typing", {
      username,
      room,
      isTyping: Boolean(payload?.isTyping),
    });
  });

  socket.on("disconnect", (reason) => {
    const { username, room } = socket.data;
    console.log(`Client disconnected: ${socket.id} (${reason})`);
    if (username && room) {
      socket.to(room).emit("user_typing", { username, room, isTyping: false });
      announce(room, `${username} left`);
    }
  });
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Allowed client origin(s): ${clientOrigins.join(", ")}`);
});
