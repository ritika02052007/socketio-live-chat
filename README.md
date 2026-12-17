# Live Chat Rooms (Socket.io)

A real-time chat app built for Sprint 12, Track B (Fullstack). The server pushes
messages to browsers instantly over WebSockets, so nobody has to refresh or poll.

- **Backend:** Node.js, Express, Socket.io (`/server`)
- **Frontend:** React 18, Vite, socket.io-client (`/client`)

## Features by phase

| Phase | What it does |
| --- | --- |
| P0 | The server logs each client handshake. The client keeps a persistent connection, sends a message, and sees the server's broadcast render in the page. |
| P1 | Users pick a name before connecting. Messages show as `[Nakul]: Hello world!`. Typing emits a `typing` event, and other clients see "Nakul is typing...". |
| P2 | Two rooms, **General** and **Tech Support**. A message only reaches clients in the same room. Switching rooms loads that room's recent history. |

## Project structure

```
socketio-chat/
├── server/
│   ├── index.js          Express + Socket.io server
│   ├── package.json
│   └── .env.example
├── client/
│   ├── index.html
│   ├── vite.config.js
│   ├── .env.example
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── socket.js     Single socket instance (autoConnect: false)
│       ├── styles.css
│       └── components/
│           ├── JoinScreen.jsx
│           ├── ChatRoom.jsx       Socket listeners + state
│           ├── Sidebar.jsx        Room selector
│           ├── MessageList.jsx
│           ├── MessageInput.jsx   Emits typing events
│           └── TypingIndicator.jsx
├── Prompts.md
└── README.md
```

## Local setup

You need Node.js 18 or newer.

```bash
# 1. Server (terminal 1)
cd server
npm install
cp .env.example .env      # Windows: copy .env.example .env
npm run dev               # http://localhost:5000

# 2. Client (terminal 2)
cd client
npm install
cp .env.example .env      # Windows: copy .env.example .env
npm run dev               # http://localhost:5173
```

## Environment variables

| App | Variable | Purpose | Default |
| --- | --- | --- | --- |
| server | `PORT` | Port to listen on | `5000` |
| server | `CLIENT_URL` | Origin allowed by CORS (comma-separate several) | `http://localhost:5173` |
| client | `VITE_SERVER_URL` | URL of the Socket.io server | `http://localhost:5000` |

## Test with two browser windows

1. Open `http://localhost:5173` in two windows, side by side.
2. Join as different names, for example `Nakul` and `Asha`. Both land in **General**.
3. Send a message in one window. It appears in both.
4. Start typing in one window. The other shows "Nakul is typing..." and it clears a moment after you stop.
5. Switch one window to **Tech Support**. Messages sent in General no longer appear there, and the reverse is also true.
6. Switch both windows to the same room again. Messages sync again and the recent history loads.

You can also check the server with Postman: *New > WebSocket Request*, then connect to the server URL.

## Deployment

### Backend on Render (or Railway)
Socket.io needs a long-lived server, so use a Node web service, not Vercel serverless.

1. Push the repo to GitHub.
2. Render: *New > Web Service*, pick the repo, set **Root Directory** to `server`.
3. Build command `npm install`, start command `npm start`.
4. Add the env var `CLIENT_URL` with your deployed frontend URL (no trailing slash). Render supplies `PORT`.
5. Open the service URL. You should see a JSON health response.

### Frontend on Vercel
1. *Add New > Project*, pick the repo, set **Root Directory** to `client`. The framework preset is Vite.
2. Add the env var `VITE_SERVER_URL` with your Render URL (no trailing slash).
3. Deploy.

### Important
`CLIENT_URL` on the server **must** be the deployed frontend URL, otherwise the
browser blocks the WebSocket connection with a CORS error. Set `VITE_SERVER_URL`
before building, because Vite bakes it in at build time. Redeploy the frontend
if you change it. On Render's free plan the server sleeps when idle, so the
first connection can take about 30 seconds.

## How it works

- `socket.data.username` and `socket.data.room` are stored on the server socket,
  so a client cannot pretend to be someone else or post into a room it has not joined.
- `io.to(room).emit(...)` delivers messages to one room only. `socket.to(room).emit(...)`
  does the same but skips the sender, which is how the typing indicator avoids showing on your own screen.
- The client registers listeners inside `useEffect` and removes them (and disconnects)
  in the cleanup function, which stops React 18 StrictMode from creating duplicates.
- On every (re)connect the client emits `join_room`, so rooms are restored after a dropped connection.
- Server history is in memory (last 50 messages per room) and clears when the server restarts.
