import { useEffect, useRef, useState } from "react";
import { socket } from "../socket.js";
import Sidebar from "./Sidebar.jsx";
import MessageList from "./MessageList.jsx";
import MessageInput from "./MessageInput.jsx";
import TypingIndicator from "./TypingIndicator.jsx";

const DEFAULT_ROOMS = ["General", "Tech Support"];

const STATUS_LABEL = {
  connecting: "Connecting...",
  connected: "Connected",
  disconnected: "Disconnected, trying to reconnect...",
};

export default function ChatRoom({ username, onLeave }) {
  const [rooms, setRooms] = useState(DEFAULT_ROOMS);
  const [room, setRoom] = useState(DEFAULT_ROOMS[0]);
  const [messages, setMessages] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [status, setStatus] = useState("connecting");

  // Listeners read the current room through a ref so they never go stale
  const roomRef = useRef(room);

  useEffect(() => {
    const onConnect = () => {
      setStatus("connected");
      // Runs on the first connection AND after every automatic reconnect
      socket.emit("join_room", { username, room: roomRef.current });
    };
    const onDisconnect = () => {
      setStatus("disconnected");
      setTypingUsers([]);
    };
    const onConnectError = () => setStatus("disconnected");

    const onRooms = (list) => {
      if (Array.isArray(list) && list.length > 0) setRooms(list);
    };

    const onHistory = ({ room: historyRoom, messages: list }) => {
      if (historyRoom !== roomRef.current) return;
      setMessages(list);
      setTypingUsers([]);
    };

    const onMessage = (message) => {
      if (message.room !== roomRef.current) return;
      setMessages((prev) => [...prev, message]);
      if (message.type === "user") {
        // Someone who just sent a message is no longer typing
        setTypingUsers((prev) => prev.filter((name) => name !== message.username));
      }
    };

    const onTyping = ({ username: name, room: typingRoom, isTyping }) => {
      if (typingRoom !== roomRef.current) return;
      setTypingUsers((prev) => {
        const others = prev.filter((existing) => existing !== name);
        return isTyping ? [...others, name] : others;
      });
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("rooms", onRooms);
    socket.on("room_history", onHistory);
    socket.on("receive_message", onMessage);
    socket.on("user_typing", onTyping);

    socket.connect();

    // Cleanup keeps React 18 StrictMode (double-invoked effects) from
    // creating duplicate listeners or duplicate connections.
    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("rooms", onRooms);
      socket.off("room_history", onHistory);
      socket.off("receive_message", onMessage);
      socket.off("user_typing", onTyping);
      socket.disconnect();
    };
  }, [username]);

  const selectRoom = (nextRoom) => {
    if (nextRoom === room) return;
    roomRef.current = nextRoom;
    setRoom(nextRoom);
    setMessages([]);
    setTypingUsers([]);
    if (socket.connected) {
      socket.emit("join_room", { username, room: nextRoom });
    }
  };

  const sendMessage = (text) => {
    socket.emit("send_message", { text, room: roomRef.current });
  };

  const sendTyping = (isTyping) => {
    socket.emit("typing", { isTyping });
  };

  const connected = status === "connected";

  return (
    <div className="app">
      <Sidebar
        rooms={rooms}
        activeRoom={room}
        onSelect={selectRoom}
        username={username}
        onLeave={onLeave}
      />

      <main className="chat">
        <header className="chat-header">
          <h2>{room}</h2>
          <p className={`status ${status}`}>
            <span className="status-dot" aria-hidden="true" />
            {STATUS_LABEL[status]}
          </p>
        </header>

        <MessageList messages={messages} username={username} room={room} />
        <TypingIndicator names={typingUsers} />

        {/* key={room} resets the draft and typing state when switching rooms */}
        <MessageInput
          key={room}
          room={room}
          disabled={!connected}
          onSend={sendMessage}
          onTyping={sendTyping}
        />
      </main>
    </div>
  );
}
