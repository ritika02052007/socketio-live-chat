import { useState } from "react";

const MAX_NAME_LENGTH = 20;

export default function JoinScreen({ onJoin }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Enter a name so others know who is talking.");
      return;
    }
    onJoin(trimmed.slice(0, MAX_NAME_LENGTH));
  };

  return (
    <main className="join">
      <form className="join-card" onSubmit={handleSubmit} noValidate>
        <h1>Join the conversation</h1>
        <p className="join-hint">
          Pick a name. It appears next to every message you send.
        </p>

        <label htmlFor="username">Your name</label>
        <input
          id="username"
          type="text"
          value={name}
          maxLength={MAX_NAME_LENGTH}
          autoFocus
          autoComplete="off"
          placeholder="Nakul"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "username-error" : undefined}
          onChange={(event) => {
            setName(event.target.value);
            if (error) setError("");
          }}
        />
        {error && (
          <p id="username-error" className="field-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="primary">
          Start chatting
        </button>
      </form>
    </main>
  );
}
