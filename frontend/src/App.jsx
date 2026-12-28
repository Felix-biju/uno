import { useState } from "react";
import { useGame } from "./hooks/useGame";
import HomeView from "./components/HomeView";
import LobbyView from "./components/LobbyView";
import GameTable from "./components/GameTable";

export default function App() {
  const {
    gameState,
    playerId,
    error,
    chat,
    createRoom,
    joinRoom,
    leaveRoom,
    addBot,
    startGame,
    playCard,
    drawCard,
    sendChat,
  } = useGame();

  // Lobby form state
  const [name, setName] = useState("");
  const [roomInput, setRoomInput] = useState("");
  const [mode, setMode] = useState("mixed");
  const [rules, setRules] = useState({
    stack_draw_cards: true,
    seven_swap: true,
    zero_pass: true,
    mercy_limit: 25,
  });

  return (
    <>
      {error && (
        <div className="error-toast" role="alert">
          <span>{error}</span>
        </div>
      )}

      {!gameState ? (
        <HomeView
          name={name}
          setName={setName}
          roomInput={roomInput}
          setRoomInput={setRoomInput}
          mode={mode}
          setMode={setMode}
          rules={rules}
          setRules={setRules}
          onCreateRoom={createRoom}
          onJoinRoom={joinRoom}
        />
      ) : gameState.status === "waiting" ? (
        <LobbyView
          gameState={gameState}
          playerId={playerId}
          onLeave={leaveRoom}
          onAddBot={addBot}
          onStartGame={startGame}
        />
      ) : (
        <GameTable
          gameState={gameState}
          playerId={playerId}
          chat={chat}
          onLeave={leaveRoom}
          onStartGame={startGame}
          onPlayCard={playCard}
          onDrawCard={drawCard}
          onSendChat={sendChat}
        />
      )}
    </>
  );
}
