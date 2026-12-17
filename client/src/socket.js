import { io } from "socket.io-client";

export const SERVER_URL =
  import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

// autoConnect is off: the connection only starts after the user picks a name
// (ChatRoom calls socket.connect() once it mounts).
export const socket = io(SERVER_URL, { autoConnect: false });
