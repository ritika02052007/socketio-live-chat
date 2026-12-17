import { useEffect, useRef, useState } from "react";

const TYPING_TIMEOUT_MS = 1500;
const MAX_TEXT_LENGTH = 500;

export default function MessageInput({ onSend, onTyping, disabled, room }) {
  const [text, setText] = useState("");
  const isTypingRef = useRef(false);
  const timerRef = useRef(null);

  const stopTyping = () => {
    clearTimeout(timerRef.current);
    if (isTypingRef.current) {
      isTypingRef.current = false;
      onTyping(false);
    }
  };

  // Clear the pending timer if the component unmounts (e.g. room switch)
  useEffect(() => () => clearTimeout(timerRef.current), []);

  const handleChange = (event) => {
    const value = event.target.value;
    setText(value);

    if (!value.trim()) {
      stopTyping();
      return;
    }

    // Emit "typing: true" once, then debounce the "typing: false"
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      onTyping(true);
    }
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(stopTyping, TYPING_TIMEOUT_MS);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setText("");
    stopTyping();
  };

  return (
    <form className="composer" onSubmit={handleSubmit}>
      <input
        type="text"
        value={text}
        maxLength={MAX_TEXT_LENGTH}
        disabled={disabled}
        autoComplete="off"
        aria-label={`Message in ${room}`}
        placeholder={disabled ? "Reconnecting..." : `Message ${room}`}
        onChange={handleChange}
      />
      <button type="submit" className="primary" disabled={disabled || !text.trim()}>
        Send
      </button>
    </form>
  );
}
