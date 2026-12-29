import asyncio
import os
import random
import string
import time
import uuid
from pathlib import Path
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

import game_engine
import bot_ai

app = FastAPI()

raw_origins = os.getenv("CORS_ORIGINS", "*").strip()
cors_origins = [o.strip() for o in raw_origins.split(",") if o.strip()] if raw_origins else ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials="*" not in cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"


class CreateRoomRequest(BaseModel):
    mode: str = "human_only"  # "human_only" | "vs_bot" | "mixed"
    variant: str = "no_mercy"  # "normal" | "no_mercy"
    max_players: int = 6
    rules: dict | None = None


class ConnectionManager:
    def __init__(self):
        self.rooms: dict[str, dict] = {}
        # room_code -> { player_id: WebSocket }
        self.connections: dict[str, dict[str, WebSocket]] = {}
        # track scheduled UNO timer tokens so we never spawn duplicates
        self.uno_tokens: set[tuple[str, str, str]] = set()

    def generate_code(self) -> str:
        while True:
            code = "".join(random.choices(string.ascii_uppercase + string.digits, k=4))
            if code not in self.rooms:
                return code

    def create_room(
        self,
        mode: str,
        rules: dict | None,
        variant: str = "no_mercy",
        max_players: int = 6,
    ) -> dict:
        code = self.generate_code()
        room = game_engine.create_room(
            code,
            mode=mode,
            rules=rules,
            variant=variant,
            max_players=max_players,
        )
        self.rooms[code] = room
        self.connections[code] = {}
        return room

    def ensure_host(self, room: dict):
        """Ensure host_id points to a remaining connected human player if one exists."""
        humans = [p for p in room["players"] if not p["is_bot"] and not p.get("left")]
        if not humans:
            room["host_id"] = None
            return
        if not any(p["id"] == room.get("host_id") for p in humans):
            room["host_id"] = humans[0]["id"]

    async def handle_player_leave(self, room_code: str, player_id: str):
        """Eliminate/fail a leaving player and keep the match flowing for everyone else."""
        room = self.rooms.get(room_code)
        conns = self.connections.get(room_code)
        if conns is not None:
            conns.pop(player_id, None)
        if not room:
            return

        changed = game_engine.eliminate_leaving_player(room, player_id)
        if not changed:
            return

        self.ensure_host(room)

        # Clean up completely empty rooms with no remaining human players
        remaining_humans = [p for p in room["players"] if not p["is_bot"] and not p.get("left")]
        if not remaining_humans and not (conns or {}):
            self.rooms.pop(room_code, None)
            self.connections.pop(room_code, None)
            return

        await self.broadcast_state(room_code)
        if room.get("status") == "playing" and room["players"]:
            idx = room["turn_index"]
            if 0 <= idx < len(room["players"]) and room["players"][idx]["is_bot"]:
                asyncio.create_task(self.run_bot_turns(room_code))

    async def broadcast_state(self, room_code: str):
        room = self.rooms.get(room_code)
        if not room:
            return
        conns = self.connections.get(room_code, {})
        dead_pids = []
        for pid, ws in list(conns.items()):
            try:
                view = game_engine.get_player_view(room, pid)
                await ws.send_json({"type": "state_update", "payload": view})
            except Exception:
                conns.pop(pid, None)
                dead_pids.append(pid)
        for pid in dead_pids:
            await self.handle_player_leave(room_code, pid)

    async def broadcast_event(self, room_code: str, event: dict):
        conns = self.connections.get(room_code, {})
        for pid, ws in list(conns.items()):
            try:
                await ws.send_json(event)
            except Exception:
                conns.pop(pid, None)

    def schedule_uno_timers(self, room_code: str):
        room = self.rooms.get(room_code)
        if not room or room["status"] != "playing":
            return
        windows = room.get("uno_windows", {})
        for pid, win in list(windows.items()):
            token = win["token"]
            key = (room_code, pid, token)
            if key in self.uno_tokens:
                continue
            self.uno_tokens.add(key)
            player = next((p for p in room["players"] if p["id"] == pid), None)
            if player and player["is_bot"]:
                asyncio.create_task(self._bot_call_uno(room_code, pid, token))
            else:
                delay = max(0.0, win["deadline"] - time.time())
                asyncio.create_task(self._uno_timeout(room_code, pid, token, delay))

    async def _bot_call_uno(self, room_code: str, player_id: str, token: str):
        try:
            await asyncio.sleep(random.uniform(0.8, 1.5))
            room = self.rooms.get(room_code)
            if not room or room["status"] != "playing":
                return
            win = room.get("uno_windows", {}).get(player_id)
            if not win or win.get("token") != token:
                return
            game_engine.call_uno(room, player_id)
            await self.broadcast_state(room_code)
        except ValueError:
            pass
        finally:
            self.uno_tokens.discard((room_code, player_id, token))

    async def _uno_timeout(self, room_code: str, player_id: str, token: str, delay: float):
        try:
            await asyncio.sleep(delay)
            room = self.rooms.get(room_code)
            if not room:
                return
            if game_engine.apply_uno_penalty(room, player_id, token):
                await self.broadcast_state(room_code)
        finally:
            self.uno_tokens.discard((room_code, player_id, token))

    async def run_bot_turns(self, room_code: str):
        """Automatically execute consecutive bot turns with a natural delay."""
        room = self.rooms.get(room_code)
        while room and room["status"] == "playing" and room["players"]:
            idx = room["turn_index"]
            if not (0 <= idx < len(room["players"])):
                break
            current = room["players"][idx]
            if current["eliminated"]:
                room["turn_index"] = game_engine.next_active_index(room, 1)
                continue
            if not current["is_bot"]:
                break

            await asyncio.sleep(1.2)
            # Re-check room state after sleep in case players left or game ended
            room = self.rooms.get(room_code)
            if not room or room["status"] != "playing" or not room["players"]:
                break
            idx = room["turn_index"]
            if not (0 <= idx < len(room["players"])):
                break
            current = room["players"][idx]
            if current["eliminated"] or not current["is_bot"]:
                continue

            move = bot_ai.choose_move(room, current["id"])

            try:
                if move["action"] == "play_card":
                    game_engine.play_card(
                        room,
                        current["id"],
                        move["card_id"],
                        chosen_color=move.get("chosen_color"),
                        swap_target_id=move.get("swap_target_id"),
                    )
                else:
                    game_engine.draw_card(room, current["id"])
            except ValueError:
                game_engine.draw_card(room, current["id"])

            self.schedule_uno_timers(room_code)
            await self.broadcast_state(room_code)


manager = ConnectionManager()


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.get("/")
def read_root():
    index_file = FRONTEND_DIST / "index.html"
    if index_file.is_file():
        return FileResponse(index_file)
    return {"message": "UNO backend is running!"}


@app.post("/rooms")
def create_room(req: CreateRoomRequest):
    room = manager.create_room(
        mode=req.mode,
        rules=req.rules,
        variant=req.variant,
        max_players=req.max_players,
    )
    return {
        "room_code": room["room_code"],
        "mode": room["mode"],
        "variant": room["variant"],
        "max_players": room["max_players"],
        "rules": room["rules"],
    }


@app.get("/rooms")
def list_rooms():
    return [
        {
            "room_code": r["room_code"],
            "mode": r["mode"],
            "variant": r.get("variant", "no_mercy"),
            "max_players": r.get("max_players", 6),
            "status": r["status"],
            "player_count": len(r["players"]),
        }
        for r in manager.rooms.values()
        if r["status"] == "waiting"
    ]


@app.websocket("/ws/{room_code}/{player_name}")
async def websocket_endpoint(websocket: WebSocket, room_code: str, player_name: str):
    room_code = room_code.upper()
    room = manager.rooms.get(room_code)
    if not room:
        await websocket.accept()
        await websocket.send_json({"type": "error", "message": "Room not found. Check the room code."})
        await websocket.close(code=4004, reason="Room not found")
        return

    max_players = room.get("max_players", 6)
    if len(room["players"]) >= max_players:
        await websocket.accept()
        await websocket.send_json({"type": "error", "message": f"Room is full ({max_players}/{max_players} players)."})
        await websocket.close(code=4006, reason="Room is full")
        return

    await websocket.accept()
    player_id = uuid.uuid4().hex[:8]

    # Add player to room; first human becomes host (admin)
    room["players"].append({
        "id": player_id,
        "name": player_name,
        "is_bot": False,
        "eliminated": False,
    })
    manager.ensure_host(room)
    manager.connections[room_code][player_id] = websocket

    await websocket.send_json({"type": "joined", "player_id": player_id})
    await websocket.send_json({
        "type": "chat_history",
        "messages": room.get("chat_history", [])[-50:],
    })
    await manager.broadcast_state(room_code)

    try:
        while True:
            data = await websocket.receive_json()
            action = data.get("action")

            try:
                if action == "add_bot":
                    if player_id != room.get("host_id"):
                        raise ValueError("Only the host can add bots.")
                    if room["mode"] == "human_only":
                        raise ValueError("Bots are disabled in human-only rooms.")
                    if room["status"] != "waiting":
                        raise ValueError("Cannot add bots after game starts.")
                    if len(room["players"]) >= room.get("max_players", 6):
                        raise ValueError(f"Room is full (max {room['max_players']} players).")
                    bot_num = sum(1 for p in room["players"] if p["is_bot"]) + 1
                    room["players"].append({
                        "id": f"bot_{uuid.uuid4().hex[:6]}",
                        "name": f"CPU-{bot_num}",
                        "is_bot": True,
                        "eliminated": False,
                    })
                    await manager.broadcast_state(room_code)

                elif action == "remove_player":
                    if player_id != room.get("host_id"):
                        raise ValueError("Only the host can remove players or bots.")
                    if room["status"] != "waiting":
                        raise ValueError("Cannot remove players while a match is running.")
                    target_id = data.get("target_id")
                    if not target_id or target_id == player_id:
                        raise ValueError("Cannot remove yourself from the lobby.")
                    target = next((p for p in room["players"] if p["id"] == target_id), None)
                    if not target:
                        raise ValueError("Player not found.")

                    room["players"] = [p for p in room["players"] if p["id"] != target_id]
                    room["hands"].pop(target_id, None)
                    room.get("uno_windows", {}).pop(target_id, None)
                    room.get("uno_called", set()).discard(target_id)
                    manager.ensure_host(room)

                    # Notify & disconnect kicked human player
                    if not target["is_bot"]:
                        target_ws = manager.connections.get(room_code, {}).pop(target_id, None)
                        if target_ws:
                            try:
                                await target_ws.send_json({
                                    "type": "kicked",
                                    "message": "You were removed from the room by the host.",
                                })
                                await target_ws.close(code=4005, reason="Removed by host")
                            except Exception:
                                pass

                    await manager.broadcast_state(room_code)

                elif action == "update_max_players":
                    if player_id != room.get("host_id"):
                        raise ValueError("Only the host can change the player limit.")
                    if room["status"] != "waiting":
                        raise ValueError("Cannot change player limit during a match.")
                    new_max = int(data.get("max_players", room.get("max_players", 6)))
                    new_max = max(2, min(10, new_max))
                    if new_max < len(room["players"]):
                        raise ValueError(
                            f"Remove players first — currently {len(room['players'])} seated."
                        )
                    room["max_players"] = new_max
                    await manager.broadcast_state(room_code)

                elif action == "start_game":
                    if player_id != room.get("host_id"):
                        raise ValueError("Only the host can start the game.")
                    game_engine.start_game(room)
                    await manager.broadcast_state(room_code)
                    asyncio.create_task(manager.run_bot_turns(room_code))

                elif action == "play_card":
                    game_engine.play_card(
                        room,
                        player_id,
                        data["card_id"],
                        chosen_color=data.get("chosen_color"),
                        swap_target_id=data.get("swap_target_id"),
                    )
                    manager.schedule_uno_timers(room_code)
                    await manager.broadcast_state(room_code)
                    asyncio.create_task(manager.run_bot_turns(room_code))

                elif action == "draw_card":
                    game_engine.draw_card(room, player_id)
                    manager.schedule_uno_timers(room_code)
                    await manager.broadcast_state(room_code)
                    asyncio.create_task(manager.run_bot_turns(room_code))

                elif action == "call_uno":
                    game_engine.call_uno(room, player_id)
                    await manager.broadcast_state(room_code)

                elif action == "leave_room":
                    await manager.handle_player_leave(room_code, player_id)
                    await websocket.close(code=1000, reason="Left room")
                    return

                elif action == "chat_message":
                    text = str(data.get("text", "")).strip()
                    if text:
                        msg = {"sender": player_name, "text": text[:200]}
                        history = room.setdefault("chat_history", [])
                        history.append(msg)
                        if len(history) > 50:
                            del history[:-50]
                        await manager.broadcast_event(room_code, {
                            "type": "chat",
                            **msg,
                        })

            except ValueError as err:
                await websocket.send_json({"type": "error", "message": str(err)})

    except (WebSocketDisconnect, Exception):
        pass
    finally:
        await manager.handle_player_leave(room_code, player_id)


# Serve built React frontend in single-service production deployments
if (FRONTEND_DIST / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")


@app.get("/{full_path:path}")
def serve_spa(full_path: str):
    if not FRONTEND_DIST.is_dir():
        return {"message": "UNO backend is running!"}
    dist_root = FRONTEND_DIST.resolve()
    candidate = (dist_root / full_path).resolve()
    if candidate.is_file() and candidate.is_relative_to(dist_root):
        return FileResponse(candidate)
    return FileResponse(dist_root / "index.html")
