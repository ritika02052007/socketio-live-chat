function describe(names) {
  if (names.length === 0) return "";
  if (names.length === 1) return `${names[0]} is typing...`;
  if (names.length === 2) return `${names[0]} and ${names[1]} are typing...`;
  const others = names.length - 2;
  return `${names[0]}, ${names[1]} and ${others} ${
    others === 1 ? "other" : "others"
  } are typing...`;
}

// Always rendered so the layout does not jump when someone starts typing.
export default function TypingIndicator({ names }) {
  return (
    <div className="typing" aria-live="polite">
      {names.length > 0 && (
        <>
          <span className="dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>{describe(names)}</span>
        </>
      )}
    </div>
  );
}
