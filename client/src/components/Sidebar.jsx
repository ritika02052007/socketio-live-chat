export default function Sidebar({ rooms, activeRoom, onSelect, username, onLeave }) {
  return (
    <aside className="sidebar">
      <div className="brand">Live rooms</div>

      <nav aria-label="Chat rooms">
        <ul className="room-list">
          {rooms.map((name) => (
            <li key={name}>
              <button
                type="button"
                className={`room-btn${name === activeRoom ? " active" : ""}`}
                aria-current={name === activeRoom ? "true" : undefined}
                onClick={() => onSelect(name)}
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="me">
        <span className="me-name" title={username}>
          {username}
        </span>
        <button type="button" className="ghost" onClick={onLeave}>
          Leave chat
        </button>
      </div>
    </aside>
  );
}
