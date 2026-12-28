import { useState, useEffect, useRef, useCallback } from "react";

const API_URL = "http://127.0.0.1:8000";
const WS_URL = "ws://127.0.0.1:8000";

export function useGame() {
  const [gameState, setGameState] = useState(null);
  const [playerId, setPlayerId] = useState(null);
  const [error, setError] = useState("");
  const [chat, setChat] = useState([]);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);

  const connect = useCallback((roomCode, playerName) => {
    if (wsRef.current) {
      wsRef.current.close();
    }

    const code = roomCode.trim().toUpperCase();
    const name = encodeURIComponent(playerName.trim());
    const ws = new WebSocket(`${WS_URL}/ws/${code}/${name}`);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      setError("");
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === "joined") {
        setPlayerId(msg.player_id);
      } else if (msg.type === "state_update") {
        setGameState(msg.payload);
      } else if (msg.type === "chat") {
        setChat((prev) => [...prev.slice(-49), { sender: msg.sender, text: msg.text }]);
      } else if (msg.type === "kicked") {
        setGameState(null);
        setPlayerId(null);
        setChat([]);
        setConnected(false);
        setError(msg.message || "You were removed from the room.");
        setTimeout(() => setError(""), 4500);
      } else if (msg.type === "error") {
        setError(msg.message);
        setTimeout(() => setError(""), 3500);
      }
    };

    ws.onclose = (event) => {
      setConnected(false);
      if (event.code === 4004) {
        setError("Room not found. Check the room code.");
      } else if (event.code === 4006) {
        setError("Room is full.");
      }
    };
  }, []);

  const createRoom = async (mode, rules, playerName, variant = "no_mercy", maxPlayers = 6) => {
    setError("");
    try {
      const res = await fetch(`${API_URL}/rooms`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, rules, variant, max_players: maxPlayers }),
      });
      if (!res.ok) throw new Error("Failed to create room");
      const data = await res.json();
      connect(data.room_code, playerName);
    } catch (err) {
      setError(err.message || "Could not reach backend server.");
    }
  };

  const send = (payload) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  };

  const leaveRoom = () => {
    if (wsRef.current) wsRef.current.close();
    setGameState(null);
    setPlayerId(null);
    setChat([]);
    setConnected(false);
  };

  useEffect(() => {
    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  return {
    gameState,
    playerId,
    error,
    chat,
    connected,
    createRoom,
    joinRoom: connect,
    leaveRoom,
    addBot: () => send({ action: "add_bot" }),
    removePlayer: (targetId) => send({ action: "remove_player", target_id: targetId }),
    updateMaxPlayers: (maxPlayers) =>
      send({ action: "update_max_players", max_players: maxPlayers }),
    startGame: () => send({ action: "start_game" }),
    playCard: (cardId, chosenColor = null, swapTargetId = null) =>
      send({
        action: "play_card",
        card_id: cardId,
        chosen_color: chosenColor,
        swap_target_id: swapTargetId,
      }),
    drawCard: () => send({ action: "draw_card" }),
    callUno: () => send({ action: "call_uno" }),
    sendChat: (text) => send({ action: "chat_message", text }),
  };
}
