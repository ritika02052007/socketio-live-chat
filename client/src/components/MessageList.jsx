import { useEffect, useRef } from "react";

const formatTime = (timestamp) =>
  new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

export default function MessageList({ messages, username, room }) {
  const endRef = useRef(null);

  // Auto-scroll to the newest message
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="messages empty">
        <p>No messages in {room} yet. Send the first one below.</p>
        <div ref={endRef} />
      </div>
    );
  }

  return (
    <ul className="messages" aria-label={`Messages in ${room}`}>
      {messages.map((message) => {
        if (message.type === "system") {
          return (
            <li key={message.id} className="msg system">
              {message.text}
            </li>
          );
        }

        const own = message.username === username;
        return (
          <li key={message.id} className={`msg ${own ? "own" : "other"}`}>
            <div className="bubble">
              <span className="who">[{message.username}]:</span>{" "}
              <span className="text">{message.text}</span>
            </div>
            <time dateTime={new Date(message.timestamp).toISOString()}>
              {formatTime(message.timestamp)}
            </time>
          </li>
        );
      })}
      <li ref={endRef} aria-hidden="true" />
    </ul>
  );
}
