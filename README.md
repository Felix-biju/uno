# UNO Live

A real-time multiplayer & AI card room built with **FastAPI + WebSockets** and **React + Vite**. Play classic **Normal UNO** or high-chaos **No Mercy** mode directly in your browser on desktop or phone.

**Live Demo:** https://uno-live-v7ue.onrender.com

> **Note:** Hosted on Render's free tier — the first visit after 15 minutes of inactivity may take ~30–60 seconds to wake up. Rooms are stored in memory, so active lobbies reset when the server restarts.

---

## Features

- **Two Game Modes**
  - **Normal** — Classic **108-card** deck (`0–9`, Skip, Reverse, `+2`, Wild, Wild `+4`) with standard rules (no stacking, no swapping, no elimination).
  - **No Mercy** — Full **124-card** deck adding `Draw +4`, `Discard All`, `Wild +6`, `Wild +10`, `Reverse +4`, and `Color Roulette`, with customizable house rules:
    - Stackable draw cards (`+2` / `+4` / `+6` / `+10`)
    - `7` swaps hands with any player
    - `0` passes hands in turn order
    - `25`-card Mercy elimination
- **Real-Time Multiplayer & Bots**
  - Create or join rooms by 4-character code (`Humans Only` or `Allow Bots`).
  - **Host Admin Controls** — Only the host can add/remove bots, kick human players, adjust the player limit (`2–10`), start matches, and trigger *Play Again*. Ownership transfers automatically if the host disconnects.
- **Tactile Graphical Table**
  - Custom glossy SVG UNO cards, tilted oval emblems, playable-card highlights, and dynamic fanned hand layout.
  - Circular turn-order seating with an animated perimeter orbit ring and traveling chevrons showing play direction (plus ripple feedback on Reverse).
  - **Live Action Captions** for swaps, hand passes, direction changes, skips, draw stacks, UNO calls, knockouts, and wins.
  - **Call UNO! Button & 5s Timer** — Pressing `CALL UNO!` marks you safe; missing the timer deals a `+2` penalty automatically. Bots call UNO automatically.
  - **4-wedge Wild Color Wheel** picker, **7's Swap** target picker, victory confetti overlay, and **Table Chat** (side panel on desktop, bottom-sheet drawer on mobile).

---

## Tech Stack

- **Backend:** Python 3.12+, FastAPI, Uvicorn, Pydantic, WebSockets
- **Frontend:** React 19, Vite 8, custom CSS design system & inline SVG artwork
- **Deployment:** Multi-stage Docker image (`node:22-alpine` → `python:3.12-slim`) on Render

---

## Project Structure

```text
uno/
├── backend/
│   ├── main.py             # FastAPI app, WebSocket manager, host controls, SPA serving
│   ├── game_engine.py      # Decks, rules, turn flow, UNO timers, live event captions
│   ├── bot_ai.py           # AI bot move selection, stacking, color & swap logic
│   └── requirements.txt    # Backend Python dependencies
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── index.css       # Felt tabletop theme, card styles, animations, responsive rules
│   │   ├── components/
│   │   │   ├── Cards.jsx       # Glossy SVG UNO cards & card backs
│   │   │   ├── GameTable.jsx   # Circular table, orbit ring, chat, Call UNO, modals
│   │   │   ├── HomeView.jsx    # Landing screen, mode/rule/limit selectors, join form
│   │   │   ├── Icons.jsx       # Inline SVG icons & avatars
│   │   │   └── LobbyView.jsx   # Waiting lounge, copyable code, host admin controls
│   │   ├── hooks/
│   │   │   └── useGame.js      # REST + WebSocket hook with auto endpoint resolution
│   │   └── utils/
│   │       └── gameUtils.js    # Client-side playable card hint helper
│   ├── package.json
│   └── vite.config.js
├── Dockerfile              # Single-service production build
├── .dockerignore
└── render.yaml             # Render blueprint configuration
```

---

## Run Locally

### 1. Backend
```bash
cd backend
python3 -m venv ../venv
source ../venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Frontend
In a second terminal:
```bash
cd frontend
npm install
npm run dev -- --host
```

Open `http://localhost:5173` on your computer — or `http://<your-local-ip>:5173` from phones on the same Wi-Fi.

---

## Build & Lint

```bash
cd frontend
npm run lint
npm run build
```

---

## Deployment

This repo is configured as a **single-service Docker deployment** (FastAPI serves both the WebSocket/REST API and the built `frontend/dist` app from one URL):

- **Render:** Connect the repository and deploy using [`render.yaml`](render.yaml) (uses `Dockerfile`, `/health` health check, and `CORS_ORIGINS=*`).
- **Docker (self-host):**
  ```bash
  docker build -t uno-live .
  docker run -p 8000:8000 -e PORT=8000 uno-live
  ```
- **Split frontend/backend (optional):** Set `VITE_API_URL` on the frontend host to your backend URL (WebSocket URL is derived automatically from `http`/`https` → `ws`/`wss`), and set `CORS_ORIGINS` on the backend.

---

## API Overview

| Endpoint | Description |
| --- | --- |
| `GET /health` | Health check (`{"status": "ok"}`) |
| `GET /rooms` | List waiting rooms (`room_code`, `mode`, `variant`, `max_players`, `player_count`) |
| `POST /rooms` | Create a room (`mode`, `variant`, `max_players`, `rules`) |
| `WS /ws/{room_code}/{player_name}` | Join a room and exchange real-time state, chat, and actions |

**WebSocket Actions:** `add_bot`, `remove_player`, `update_max_players`, `start_game`, `play_card`, `draw_card`, `call_uno`, `chat_message`.
