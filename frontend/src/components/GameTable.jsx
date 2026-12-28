import { useMemo, useState } from "react";
import Card, { CardBack } from "./Cards";
import { isCardPlayable } from "../utils/gameUtils";
import {
  BotIcon,
  CardsIcon,
  ChatIcon,
  FlameIcon,
  LogoutIcon,
  PlayIcon,
  PlayerAvatar,
  RotateIcon,
  TrophyIcon,
} from "./Icons";

const COLOR_HEX_MAP = {
  red: "#ef233c",
  blue: "#1d7afc",
  green: "#16b868",
  yellow: "#ffca28",
};

const CONFETTI_COLORS = ["#ef233c", "#1d7afc", "#16b868", "#ffca28", "#ffffff", "#a855f7"];

function OpponentMiniFan({ count }) {
  const shown = Math.min(count, 6);
  return (
    <div className="mini-hand-fan" aria-hidden="true">
      {shown === 0 ? (
        <span style={{ fontSize: "0.7rem", color: "var(--text-dim)" }}>0 cards</span>
      ) : (
        Array.from({ length: shown }).map((_, i) => {
          const mid = (shown - 1) / 2;
          const rot = (i - mid) * 7;
          const marginLeft = i === 0 ? 0 : -11;
          return (
            <div
              key={i}
              className="mini-card-back"
              style={{
                transform: `rotate(${rot}deg) translateY(${Math.abs(i - mid) * 1.4}px)`,
                marginLeft,
                zIndex: i,
              }}
            />
          );
        })
      )}
    </div>
  );
}

function OrbitRing({ direction, activeColor }) {
  const strokeColor = COLOR_HEX_MAP[activeColor] || "#ffca28";
  const spinClass = direction === -1 ? "orbit-ring-spin-ccw" : "orbit-ring-spin-cw";

  return (
    <svg className="orbit-svg" viewBox="0 0 600 300" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <filter id="ringGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {/* Subtle outer orbit guide */}
      <ellipse
        cx="300"
        cy="150"
        rx="288"
        ry="138"
        fill="none"
        stroke={strokeColor}
        strokeOpacity="0.28"
        strokeWidth="3"
        strokeDasharray="16 14"
        filter="url(#ringGlow)"
      />
      {/* Rotating marker ticks inside SVG using circular dash animation feel */}
      <g className={spinClass} style={{ transformOrigin: "300px 150px" }}>
        <circle
          cx="300"
          cy="150"
          r="116"
          fill="none"
          stroke={strokeColor}
          strokeOpacity="0.22"
          strokeWidth="2"
          strokeDasharray="10 18"
        />
        {/* Arrowhead hints */}
        {direction === 1 ? (
          <>
            <polygon points="300,29 312,34 300,39" fill={strokeColor} opacity="0.7" />
            <polygon points="300,271 288,266 300,261" fill={strokeColor} opacity="0.7" />
          </>
        ) : (
          <>
            <polygon points="300,29 288,34 300,39" fill={strokeColor} opacity="0.7" />
            <polygon points="300,271 312,266 300,261" fill={strokeColor} opacity="0.7" />
          </>
        )}
      </g>
    </svg>
  );
}

function VictoryConfetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 34 }).map((_, i) => ({
        id: i,
        left: `${(i * 2.95) % 100}%`,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        dur: `${2.8 + (i % 5) * 0.55}s`,
        delay: `-${(i % 7) * 0.5}s`,
        size: 8 + (i % 3) * 3,
      })),
    []
  );

  return (
    <div className="confetti-layer" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{
            left: p.left,
            width: p.size,
            height: p.size * 1.6,
            background: p.color,
            "--fall-dur": p.dur,
            "--fall-delay": p.delay,
          }}
        />
      ))}
    </div>
  );
}

export default function GameTable({
  gameState,
  playerId,
  chat,
  onLeave,
  onStartGame,
  onPlayCard,
  onDrawCard,
  onSendChat,
}) {
  const [wildCard, setWildCard] = useState(null);
  const [swapCard, setSwapCard] = useState(null);
  const [chatInput, setChatInput] = useState("");
  const [mobileChatOpen, setMobileChatOpen] = useState(false);

  const isMyTurn = gameState.current_turn === playerId;
  const activeColor = gameState.active_color || "yellow";
  const themeClass = `theme-${activeColor}`;
  const opponents = gameState.players.filter((p) => p.id !== playerId);
  const currentTurnPlayer = gameState.players.find((p) => p.id === gameState.current_turn);
  const mercyLimit = gameState.rules?.mercy_limit || 0;
  const myCount = gameState.your_hand.length;
  const mercyPct = mercyLimit > 0 ? Math.min(100, (myCount / mercyLimit) * 100) : 0;

  // Dynamic card overlap so large hands stay compact and easy to click
  const overlapPx = useMemo(() => {
    if (myCount <= 5) return 8;
    if (myCount <= 8) return -16;
    if (myCount <= 12) return -28;
    if (myCount <= 16) return -38;
    return -46;
  }, [myCount]);

  const handleCardClick = (card) => {
    if (!isMyTurn || gameState.status !== "playing") return;
    if (!isCardPlayable(card, gameState)) return;

    if (card.color === "wild") {
      setWildCard(card);
      return;
    }

    const targets = opponents.filter((p) => !p.eliminated);
    if (card.value === "7" && gameState.rules?.seven_swap && targets.length > 0) {
      setSwapCard(card);
      return;
    }

    onPlayCard(card.id);
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onSendChat(chatInput);
    setChatInput("");
  };

  const playableCount = gameState.your_hand.filter((c) => isCardPlayable(c, gameState)).length;

  return (
    <div className={`felt-bg ${themeClass}`}>
      <div className="game-shell">
        {/* Top Bar */}
        <header className="game-topbar">
          <div className="topbar-left">
            <span className="topbar-room-badge">{gameState.room_code}</span>
            <span className="active-color-pill">
              <span className="color-dot" />
              {activeColor}
            </span>
            <span className="direction-pill" title="Turn order direction">
              <RotateIcon size={14} ccw={gameState.direction === -1} />
              {gameState.direction === 1 ? "Clockwise" : "Reverse"}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              className="btn btn-ghost chat-toggle-fab"
              onClick={() => setMobileChatOpen((v) => !v)}
            >
              <ChatIcon size={14} /> Chat ({chat.length})
            </button>
            <button type="button" onClick={onLeave} className="btn btn-ghost">
              <LogoutIcon size={14} /> Exit
            </button>
          </div>
        </header>

        {/* Main Arena */}
        <main className="game-main">
          <div className="table-stage">
            {/* Opponents Row */}
            <div className="opponents-row">
              {opponents.map((p) => {
                const isTurn = gameState.current_turn === p.id && gameState.status === "playing";
                const isUno = !p.eliminated && p.card_count === 1;
                const isDanger = mercyLimit > 0 && p.card_count >= mercyLimit - 5 && !p.eliminated;

                return (
                  <div
                    key={p.id}
                    className={`opponent-pod ${isTurn ? "opponent-pod--active" : ""} ${
                      p.eliminated ? "opponent-pod--eliminated" : ""
                    }`}
                  >
                    {isUno && <span className="uno-callout-badge">UNO!</span>}

                    <div className="opponent-header">
                      <PlayerAvatar name={p.name} isBot={p.is_bot} size="sm" seed={p.id} />
                      <div style={{ minWidth: 0 }}>
                        <div className="opponent-name">{p.name}</div>
                        <div className="opponent-meta">
                          {p.is_bot && <BotIcon size={11} />}
                          <span>{isTurn ? "Playing..." : p.is_bot ? "Bot" : "Player"}</span>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <OpponentMiniFan count={p.card_count} />
                      <span
                        className={`card-count-pill ${isDanger ? "card-count-pill--danger" : ""}`}
                      >
                        {p.card_count}
                      </span>
                    </div>

                    {p.eliminated && <span className="eliminated-stamp">OUT</span>}
                  </div>
                );
              })}
            </div>

            {/* Center Felt Oval Table */}
            <div className="felt-arena-wrap">
              {gameState.pending_draw > 0 && (
                <div className="penalty-banner">
                  <FlameIcon size={15} />
                  <span>
                    STACK ACTIVE: +{gameState.pending_draw} CARDS
                  </span>
                </div>
              )}

              <div className="felt-oval">
                <OrbitRing direction={gameState.direction} activeColor={activeColor} />

                {/* Draw Deck Stack */}
                <button
                  type="button"
                  onClick={onDrawCard}
                  disabled={!isMyTurn || gameState.status !== "playing"}
                  className="deck-stack-btn"
                  aria-label={
                    gameState.pending_draw > 0
                      ? `Draw ${gameState.pending_draw} penalty cards`
                      : "Draw a card"
                  }
                >
                  <div className="deck-stack-visual">
                    <div className="deck-layer deck-layer-3">
                      <CardBack size="lg" />
                    </div>
                    <div className="deck-layer deck-layer-2">
                      <CardBack size="lg" />
                    </div>
                    <div className="deck-layer deck-layer-1">
                      <CardBack size="lg" />
                    </div>
                    <span
                      className={`deck-action-label ${
                        gameState.pending_draw > 0 ? "deck-action-label--penalty" : ""
                      }`}
                    >
                      {gameState.pending_draw > 0 ? `DRAW +${gameState.pending_draw}` : "DRAW"}
                    </span>
                  </div>
                </button>

                {/* Discard Pile */}
                <div className="discard-pile">
                  <div className="discard-ghost-card" aria-hidden="true" />
                  <div className="discard-top-wrap">
                    <Card
                      key={gameState.top_card?.id || "top"}
                      card={gameState.top_card}
                      size="lg"
                      pop
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Turn Indicator */}
            <div className={`turn-status-pill ${isMyTurn ? "turn-status-pill--mine" : ""}`}>
              <span className="turn-dot" />
              {gameState.status === "finished" ? (
                <span>Match Finished — {gameState.winner} Won!</span>
              ) : isMyTurn ? (
                <span>
                  Your Turn!{" "}
                  {gameState.pending_draw > 0
                    ? playableCount > 0
                      ? `Stack a draw card or take +${gameState.pending_draw}`
                      : `No stack available — click DRAW +${gameState.pending_draw}`
                    : playableCount > 0
                    ? `${playableCount} playable card${playableCount === 1 ? "" : "s"}`
                    : "No match — click the deck to draw"}
                </span>
              ) : (
                <span>
                  Waiting for <strong style={{ color: "#ffd747" }}>{currentTurnPlayer?.name}</strong>
                  ...
                </span>
              )}
            </div>
          </div>

          {/* Side Chat */}
          <aside className={`chat-panel ${mobileChatOpen ? "" : "chat-panel--collapsed"}`}>
            <div className="chat-header">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <ChatIcon size={14} /> Table Chat
              </span>
              <span style={{ fontSize: "0.7rem", opacity: 0.7 }}>{chat.length}</span>
            </div>
            <div className="chat-messages">
              {chat.length === 0 ? (
                <div className="chat-empty">No messages yet. Say hi to the table!</div>
              ) : (
                chat.map((c, idx) => (
                  <div key={idx} className="chat-bubble">
                    <span className="chat-sender">{c.sender}:</span>
                    <span>{c.text}</span>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleSendChat} className="chat-form">
              <input
                type="text"
                placeholder="Type a message..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                className="chat-input"
              />
              <button
                type="submit"
                className="btn btn-primary"
                style={{ padding: "8px 12px", fontSize: "0.78rem", borderBottomWidth: 2 }}
              >
                Send
              </button>
            </form>
          </aside>
        </main>

        {/* Bottom Player Hand Fan Dock */}
        <footer className="hand-dock">
          <div className="hand-meta-bar">
            <span className="hand-count-label">
              <CardsIcon size={14} /> Your Hand ({myCount})
            </span>

            {mercyLimit > 0 && (
              <div className="mercy-meter" title={`Eliminated at ${mercyLimit} cards`}>
                <span>Mercy</span>
                <div className="mercy-bar-track">
                  <div
                    className="mercy-bar-fill"
                    style={{
                      width: `${mercyPct}%`,
                      background:
                        mercyPct > 75
                          ? "#ef233c"
                          : mercyPct > 50
                          ? "#f59e0b"
                          : "#16b868",
                    }}
                  />
                </div>
                <span>
                  {myCount}/{mercyLimit}
                </span>
              </div>
            )}
          </div>

          <div className="hand-fan-scroll">
            <div className="hand-fan">
              {gameState.your_hand.map((card, i) => {
                const playable = isMyTurn && isCardPlayable(card, gameState);
                const mid = (myCount - 1) / 2;
                const maxSpread = myCount > 10 ? 1.4 : 2.6;
                const fanRot = Math.max(-14, Math.min(14, (i - mid) * maxSpread));
                const arcY = Math.min(24, Math.abs(i - mid) * (myCount > 10 ? 1.4 : 2.6));

                return (
                  <div
                    key={card.id}
                    className="hand-card-slot"
                    style={{
                      marginLeft: i === 0 ? 0 : overlapPx,
                      zIndex: i + 1,
                    }}
                  >
                    <Card
                      card={card}
                      isHand
                      playable={playable}
                      disabled={!playable || gameState.status !== "playing"}
                      onClick={() => handleCardClick(card)}
                      style={{
                        transform: `translateY(${arcY}px) rotate(${fanRot}deg)`,
                        "--fan-rot": `${fanRot}deg`,
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </footer>
      </div>

      {/* Victory Celebration Overlay */}
      {gameState.status === "finished" && (
        <>
          <VictoryConfetti />
          <div className="modal-backdrop">
            <div className="modal-card">
              <TrophyIcon size={64} />
              <div>
                <span className="field-label" style={{ justifyContent: "center", color: "#ffd747" }}>
                  Champion
                </span>
                <h2 className="modal-title" style={{ fontSize: "1.9rem" }}>
                  {gameState.winner} Wins!
                </h2>
              </div>
              <div style={{ display: "flex", gap: 10, width: "100%" }}>
                <button
                  type="button"
                  onClick={onStartGame}
                  className="btn btn-gold"
                  style={{ flex: 1 }}
                >
                  <PlayIcon size={15} /> Play Again
                </button>
                <button
                  type="button"
                  onClick={onLeave}
                  className="btn btn-ghost"
                  style={{ padding: "12px 16px" }}
                >
                  Leave
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Wild Color Wheel Picker Modal */}
      {wildCard && (
        <div className="modal-backdrop" onClick={() => setWildCard(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Pick the Next Color</h3>
            <div className="color-wheel-grid">
              {["red", "blue", "green", "yellow"].map((color) => (
                <button
                  key={color}
                  type="button"
                  className={`color-wedge color-wedge--${color}`}
                  onClick={() => {
                    onPlayCard(wildCard.id, color);
                    setWildCard(null);
                  }}
                >
                  {color}
                </button>
              ))}
              <div className="color-wheel-center">WILD</div>
            </div>
            <button
              type="button"
              onClick={() => setWildCard(null)}
              className="btn btn-ghost"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* 7's Swap Target Modal */}
      {swapCard && (
        <div className="modal-backdrop" onClick={() => setSwapCard(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Swap Hands With...</h3>
            <div className="swap-list">
              {opponents
                .filter((p) => !p.eliminated)
                .map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="swap-target-btn"
                    onClick={() => {
                      onPlayCard(swapCard.id, null, p.id);
                      setSwapCard(null);
                    }}
                  >
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                      <PlayerAvatar name={p.name} isBot={p.is_bot} size="sm" seed={p.id} />
                      <strong style={{ fontSize: "0.95rem" }}>{p.name}</strong>
                    </span>
                    <span className="card-count-pill">{p.card_count} cards</span>
                  </button>
                ))}
            </div>
            <button
              type="button"
              onClick={() => setSwapCard(null)}
              className="btn btn-ghost"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
