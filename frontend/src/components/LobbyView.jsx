import { useState } from "react";
import Card from "./Cards";
import {
  BotIcon,
  CardsIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  CrownIcon,
  FlameIcon,
  LogoutIcon,
  PlayIcon,
  PlayerAvatar,
  RotateIcon,
  SkullIcon,
  SwapIcon,
  UsersIcon,
} from "./Icons";

export default function LobbyView({
  gameState,
  playerId,
  onLeave,
  onAddBot,
  onRemovePlayer,
  onUpdateMaxPlayers,
  onStartGame,
}) {
  const [copied, setCopied] = useState(false);

  const isHost = gameState.host_id === playerId;
  const hostPlayer = gameState.players.find((p) => p.id === gameState.host_id);
  const maxPlayers = gameState.max_players || 6;
  const playerCount = gameState.players.length;
  const isFull = playerCount >= maxPlayers;
  const emptyCount = Math.max(0, maxPlayers - playerCount);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(gameState.room_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="felt-bg">
      <div className="floating-deco" aria-hidden="true">
        <div className="floating-card-wrap" style={{ top: "10%", left: "6%", "--r": "-16deg", "--dur": "8s" }}>
          <Card card={{ color: "green", value: "draw2" }} />
        </div>
        <div className="floating-card-wrap" style={{ bottom: "10%", right: "7%", "--r": "15deg", "--dur": "7.5s" }}>
          <Card card={{ color: "red", value: "0" }} />
        </div>
      </div>

      <div className="screen-center">
        <div className="glass-panel lobby-panel">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <div>
              <span className="field-label" style={{ marginBottom: 2 }}>
                Waiting Lounge {isHost ? "• Host Admin" : ""}
              </span>
              <h2 style={{ fontFamily: "var(--font-display)", margin: 0, fontSize: "1.4rem" }}>
                Gather Your Players
              </h2>
            </div>
            <button type="button" onClick={onLeave} className="btn btn-ghost">
              <LogoutIcon size={14} /> Leave
            </button>
          </div>

          <div className="room-ticket">
            <div>
              <div className="field-label" style={{ color: "rgba(255, 215, 71, 0.8)", marginBottom: 4 }}>
                Share Room Code
              </div>
              <div className="room-code-big">{gameState.room_code}</div>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="btn btn-gold"
              style={{ padding: "10px 14px", fontSize: "0.84rem" }}
            >
              {copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>

          {/* Active Rules Summary */}
          <div className="lobby-rules-chips">
            <span
              className={`rule-chip ${
                gameState.variant === "normal" ? "rule-chip--normal" : "rule-chip--nomercy"
              }`}
            >
              {gameState.variant === "normal" ? <CardsIcon size={13} /> : <FlameIcon size={13} />}
              {gameState.variant === "normal" ? "Normal" : "No Mercy"}
            </span>
            <span className="rule-chip">
              {gameState.mode === "human_only" ? <UsersIcon size={13} /> : <BotIcon size={13} />}
              {gameState.mode === "human_only" ? "Humans Only" : "Bots Allowed"}
            </span>
            <span className="rule-chip">
              <UsersIcon size={13} /> Max {maxPlayers}
            </span>
            {gameState.rules?.stack_draw_cards && (
              <span className="rule-chip">
                <FlameIcon size={13} /> Stacking
              </span>
            )}
            {gameState.rules?.seven_swap && (
              <span className="rule-chip">
                <SwapIcon size={13} /> 7-Swap
              </span>
            )}
            {gameState.rules?.zero_pass && (
              <span className="rule-chip">
                <RotateIcon size={13} /> 0-Pass
              </span>
            )}
            {gameState.rules?.mercy_limit > 0 && (
              <span className="rule-chip">
                <SkullIcon size={13} /> Mercy ({gameState.rules.mercy_limit})
              </span>
            )}
          </div>

          {/* Seated Players Grid + Host Limit Control */}
          <div>
            <div className="seats-header-row">
              <span className="field-label" style={{ marginBottom: 0 }}>
                Table Seats ({playerCount} / {maxPlayers})
              </span>
              {isHost && (
                <div className="seat-limit-stepper" title="Adjust room player limit">
                  <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "var(--text-muted)" }}>
                    Limit
                  </span>
                  <button
                    type="button"
                    className="stepper-btn"
                    disabled={maxPlayers <= Math.max(2, playerCount)}
                    onClick={() => onUpdateMaxPlayers(maxPlayers - 1)}
                    aria-label="Decrease max players"
                  >
                    −
                  </button>
                  <span className="stepper-val">{maxPlayers}</span>
                  <button
                    type="button"
                    className="stepper-btn"
                    disabled={maxPlayers >= 10}
                    onClick={() => onUpdateMaxPlayers(maxPlayers + 1)}
                    aria-label="Increase max players"
                  >
                    +
                  </button>
                </div>
              )}
            </div>

            <div className="lobby-seats">
              {gameState.players.map((p) => {
                const isYou = p.id === playerId;
                const isSeatHost = p.id === gameState.host_id;
                const canRemove = isHost && !isYou;

                return (
                  <div
                    key={p.id}
                    className="lobby-seat"
                    style={
                      isYou
                        ? {
                            borderColor: "rgba(255, 215, 71, 0.75)",
                            background: "rgba(255, 202, 40, 0.1)",
                          }
                        : undefined
                    }
                  >
                    <PlayerAvatar name={p.name} isBot={p.is_bot} seed={p.id} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="lobby-seat-name-row">
                        <span className="lobby-seat-name">{p.name}</span>
                        {isSeatHost && (
                          <span className="host-badge" title="Room Host">
                            <CrownIcon size={10} /> HOST
                          </span>
                        )}
                      </div>
                      <div
                        style={{
                          fontSize: "0.72rem",
                          fontWeight: 700,
                          color: isYou ? "#ffd747" : "var(--text-muted)",
                        }}
                      >
                        {isYou
                          ? isSeatHost
                            ? "You • Admin"
                            : "You • Player"
                          : p.is_bot
                          ? "AI Bot"
                          : "Human Player"}
                      </div>
                    </div>

                    {canRemove && (
                      <button
                        type="button"
                        className="kick-btn"
                        onClick={() => onRemovePlayer(p.id)}
                        title={`Remove ${p.name}`}
                        aria-label={`Remove ${p.name}`}
                      >
                        <CloseIcon size={13} />
                      </button>
                    )}
                  </div>
                );
              })}

              {Array.from({ length: emptyCount }).map((_, idx) => (
                <div key={`empty-${idx}`} className="lobby-seat lobby-seat--empty">
                  Open Seat
                </div>
              ))}
            </div>
          </div>

          {isHost ? (
            <>
              <div style={{ display: "flex", gap: 10 }}>
                {gameState.mode !== "human_only" && (
                  <button
                    type="button"
                    disabled={isFull}
                    onClick={onAddBot}
                    className="btn btn-success"
                    style={{ flex: 1 }}
                  >
                    <BotIcon size={17} /> {isFull ? "Room Full" : "+ Add Bot"}
                  </button>
                )}
                <button
                  type="button"
                  disabled={playerCount < 2}
                  onClick={onStartGame}
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                >
                  <PlayIcon size={16} /> Start Match
                </button>
              </div>
              {playerCount < 2 && (
                <p style={{ textAlign: "center", fontSize: "0.78rem", color: "var(--text-muted)", margin: 0 }}>
                  Need at least 2 players to deal the cards.
                </p>
              )}
            </>
          ) : (
            <div className="waiting-host-pill">
              <CrownIcon size={14} />
              <span>
                Waiting for <strong>{hostPlayer?.name || "the host"}</strong> to start the match...
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
