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
    removePlayer,
    updateMaxPlayers,
    startGame,
    playCard,
    drawCard,
    callUno,
    sendChat,
  } = useGame();

  // Lobby form state
  const [name, setName] = useState("");
  const [roomInput, setRoomInput] = useState("");
  const [mode, setMode] = useState("mixed");
  const [variant, setVariant] = useState("no_mercy");
  const [maxPlayers, setMaxPlayers] = useState(6);
  const [rules, setRules] = useState({
    stack_draw_cards: true,
    seven_swap: true,
    zero_pass: true,
    mercy_limit: 25,
  });

  const handleVariantChange = (nextVariant) => {
    setVariant(nextVariant);
    if (nextVariant === "normal") {
      setRules({
        stack_draw_cards: false,
        seven_swap: false,
        zero_pass: false,
        mercy_limit: 0,
      });
    } else {
      setRules({
        stack_draw_cards: true,
        seven_swap: true,
        zero_pass: true,
        mercy_limit: 25,
      });
    }
  };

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
          variant={variant}
          onVariantChange={handleVariantChange}
          maxPlayers={maxPlayers}
          setMaxPlayers={setMaxPlayers}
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
          onRemovePlayer={removePlayer}
          onUpdateMaxPlayers={updateMaxPlayers}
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
          onCallUno={callUno}
          onSendChat={sendChat}
        />
      )}
    </>
  );
}
