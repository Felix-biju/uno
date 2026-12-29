import { useEffect, useMemo, useRef, useState } from "react";
import Card, { CardBack } from "./Cards";
import { isCardPlayable } from "../utils/gameUtils";
import {
  BotIcon,
  CardsIcon,
  ChatIcon,
  CrownIcon,
  FlameIcon,
  LogoutIcon,
  PlayIcon,
  PlayerAvatar,
  RotateIcon,
  SkullIcon,
  SwapIcon,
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

function getSeatPositions(count) {
  if (count <= 0) return [];
  if (count === 1) return [{ x: 50, y: 12, mobileY: 0 }];
  if (count === 2) {
    return [
      { x: 26, y: 15, mobileY: 8 },
      { x: 74, y: 15, mobileY: 8 },
    ];
  }
  if (count === 3) {
    return [
      { x: 10, y: 50, mobileY: 12 },
      { x: 50, y: 11, mobileY: 0 },
      { x: 90, y: 50, mobileY: 12 },
    ];
  }
  if (count === 4) {
    return [
      { x: 10, y: 55, mobileY: 12 },
      { x: 30, y: 13, mobileY: 0 },
      { x: 70, y: 13, mobileY: 0 },
      { x: 90, y: 55, mobileY: 12 },
    ];
  }

  // 5+ opponents evenly curved along a wide upper semicircle
  const startDeg = 176;
  const endDeg = 364;
  return Array.from({ length: count }).map((_, i) => {
    const t = i / (count - 1);
    const deg = startDeg + t * (endDeg - startDeg);
    const rad = (deg * Math.PI) / 180;
    const x = 50 + Math.cos(rad) * 41;
    const y = 55 + Math.sin(rad) * 43;
    const mobileY = Math.round(Math.abs(t - 0.5) * 20);
    return { x, y, mobileY };
  });
}

function buildStadiumPath(x, y, w, h, r) {
  return (
    `M ${x + w / 2} ${y} ` +
    `H ${x + w - r} ` +
    `A ${r} ${r} 0 0 1 ${x + w} ${y + r} ` +
    `V ${y + h - r} ` +
    `A ${r} ${r} 0 0 1 ${x + w - r} ${y + h} ` +
    `H ${x + r} ` +
    `A ${r} ${r} 0 0 1 ${x} ${y + h - r} ` +
    `V ${y + r} ` +
    `A ${r} ${r} 0 0 1 ${x + r} ${y} Z`
  );
}

function buildStadiumPathCCW(x, y, w, h, r) {
  return (
    `M ${x + w / 2} ${y} ` +
    `H ${x + r} ` +
    `A ${r} ${r} 0 0 0 ${x} ${y + r} ` +
    `V ${y + h - r} ` +
    `A ${r} ${r} 0 0 0 ${x + r} ${y + h} ` +
    `H ${x + w - r} ` +
    `A ${r} ${r} 0 0 0 ${x + w} ${y + h - r} ` +
    `V ${y + r} ` +
    `A ${r} ${r} 0 0 0 ${x + w - r} ${y} Z`
  );
}

function OrbitRing({ containerRef, direction, activeColor, flipKey }) {
  const [box, setBox] = useState({ width: 580, height: 270, borderWidth: 10 });

  useEffect(() => {
    const el = containerRef?.current;
    if (!el) return;

    const measure = () => {
      const bw = parseFloat(window.getComputedStyle(el).borderTopWidth) || 0;
      const width = el.offsetWidth;
      const height = el.offsetHeight;
      if (width > 0 && height > 0) {
        setBox((prev) =>
          prev.width === width && prev.height === height && prev.borderWidth === bw
            ? prev
            : { width, height, borderWidth: bw }
        );
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [containerRef]);

  const strokeColor = COLOR_HEX_MAP[activeColor] || "#ffca28";
  const isCCW = direction === -1;
  const pad = 22;
  const { width, height, borderWidth } = box;

  // Trace dead-center along the platform's outer stadium/pill border rail
  const rectX = pad + borderWidth / 2;
  const rectY = pad + borderWidth / 2;
  const rectW = Math.max(10, width - borderWidth);
  const rectH = Math.max(10, height - borderWidth);
  const radius = Math.min(rectW, rectH) / 2;
  const svgW = width + pad * 2;
  const svgH = height + pad * 2;

  const orbitPath = isCCW
    ? buildStadiumPathCCW(rectX, rectY, rectW, rectH, radius)
    : buildStadiumPath(rectX, rectY, rectW, rectH, radius);
  const dur = 8.4;
  const arrowCount = 4;

  return (
    <svg
      className="orbit-svg"
      style={{
        top: -(pad + borderWidth),
        left: -(pad + borderWidth),
        width: svgW,
        height: svgH,
      }}
      viewBox={`0 0 ${svgW} ${svgH}`}
      aria-hidden="true"
    >
      <defs>
        <filter id="ringGlow" x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Brief expanding ripple when direction flips */}
      {flipKey > 0 && (
        <rect
          key={`ripple-${flipKey}`}
          className="reverse-ripple-ring"
          style={{ transformOrigin: `${svgW / 2}px ${svgH / 2}px` }}
          x={rectX}
          y={rectY}
          width={rectW}
          height={rectH}
          rx={radius}
          ry={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="5"
          filter="url(#ringGlow)"
        />
      )}

      {/* Subtle soft base rail aligned with the platform edge */}
      <rect
        x={rectX}
        y={rectY}
        width={rectW}
        height={rectH}
        rx={radius}
        ry={radius}
        fill="none"
        stroke={strokeColor}
        strokeOpacity="0.22"
        strokeWidth="5"
      />

      {/* Animated marching dashes always march forward along orbitPath (CW or CCW) */}
      <path
        d={orbitPath}
        fill="none"
        stroke={strokeColor}
        strokeOpacity="0.78"
        strokeWidth="3.5"
        strokeDasharray="18 22"
        strokeLinecap="round"
        className="orbit-dash-cw"
        filter="url(#ringGlow)"
      />

      {/* High-contrast chevrons physically traveling along the platform edge */}
      {Array.from({ length: arrowCount }).map((_, idx) => {
        const begin = `-${((idx / arrowCount) * dur).toFixed(2)}s`;
        return (
          <g key={`${direction}-${rectW}-${rectH}-${idx}`} filter="url(#ringGlow)">
            <path
              d="M -10 -7.5 L 8 0 L -10 7.5 L -5 0 Z"
              fill={strokeColor}
              stroke="#0a1015"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M -5 -3.8 L 4 0 L -5 3.8 L -2.5 0 Z"
              fill="#ffffff"
              opacity="0.9"
            />
            <animateMotion
              dur={`${dur}s`}
              repeatCount="indefinite"
              rotate="auto"
              begin={begin}
              path={orbitPath}
            />
          </g>
        );
      })}
    </svg>
  );
}

const CAPTION_ICONS = {
  swap: SwapIcon,
  reverse: RotateIcon,
  skip: SkullIcon,
  draw: FlameIcon,
  out: SkullIcon,
  win: TrophyIcon,
  uno: FlameIcon,
  discard: CardsIcon,
  wild: CardsIcon,
  start: PlayIcon,
  info: CardsIcon,
};

function LiveCaptions({ events = [] }) {
  if (!events.length) return null;
  const latest = events[events.length - 1];
  const prev = events.length > 1 ? events[events.length - 2] : null;
  const IconComp = CAPTION_ICONS[latest.kind] || CardsIcon;

  return (
    <div className="live-captions" aria-live="polite" aria-atomic="true">
      {prev && (
        <div className="live-caption-prev" key={`prev-${prev.id}`}>
          {prev.text}
        </div>
      )}
      <div
        className={`live-caption-pill live-caption-pill--${latest.kind || "info"}`}
        key={`cur-${latest.id}`}
      >
        <span className="live-caption-icon">
          <IconComp size={14} />
        </span>
        <span className="live-caption-text">{latest.text}</span>
      </div>
    </div>
  );
}

function UnoCallButton({ unoWindow, onCallUno }) {
  const serverRemaining = unoWindow?.remaining_ms ?? 0;
  const totalMs = unoWindow?.total_ms ?? 5000;

  const [deadline] = useState(() => Date.now() + serverRemaining);
  const [remainingMs, setRemainingMs] = useState(serverRemaining);

  useEffect(() => {
    const id = setInterval(() => {
      const left = Math.max(0, deadline - Date.now());
      setRemainingMs(left);
      if (left <= 0) clearInterval(id);
    }, 50);

    return () => clearInterval(id);
  }, [deadline]);

  const pct = totalMs > 0 ? Math.max(0, Math.min(100, (remainingMs / totalMs) * 100)) : 0;
  const isCritical = remainingMs <= 2000;

  return (
    <button
      type="button"
      onClick={onCallUno}
      className={`uno-call-btn ${isCritical ? "uno-call-btn--critical" : ""}`}
    >
      <span className="uno-call-btn-row">
        <span className="uno-call-btn-label">CALL UNO!</span>
        <span className="uno-call-btn-time">{(remainingMs / 1000).toFixed(1)}s</span>
      </span>
      <span className="uno-call-timer-track" aria-hidden="true">
        <span
          className="uno-call-timer-fill"
          style={{ width: `${pct}%` }}
        />
      </span>
    </button>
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
  onCallUno,
  onSendChat,
}) {
  const [wildCard, setWildCard] = useState(null);
  const [swapCard, setSwapCard] = useState(null);
  const [chatInput, setChatInput] = useState("");
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [dismissedChatLen, setDismissedChatLen] = useState(chat.length);
  const [isCompactChat, setIsCompactChat] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 1360px)").matches : false
  );
  const [flipKey, setFlipKey] = useState(0);
  const prevDirectionRef = useRef(gameState.direction);
  const chatListRef = useRef(null);
  const feltOvalRef = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1360px)");
    const onChange = (e) => setIsCompactChat(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const latestChatMsg =
    isCompactChat && !mobileChatOpen && chat.length > dismissedChatLen
      ? chat[chat.length - 1]
      : null;

  useEffect(() => {
    if (!isCompactChat || mobileChatOpen || chat.length <= dismissedChatLen) return;
    const timer = setTimeout(() => setDismissedChatLen(chat.length), 2000);
    return () => clearTimeout(timer);
  }, [chat.length, dismissedChatLen, isCompactChat, mobileChatOpen]);

  useEffect(() => {
    if (prevDirectionRef.current !== gameState.direction) {
      prevDirectionRef.current = gameState.direction;
      setFlipKey((k) => k + 1);
    }
  }, [gameState.direction]);

  useEffect(() => {
    const el = chatListRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [chat, mobileChatOpen]);

  const isMyTurn = gameState.current_turn === playerId;
  const isHost = gameState.host_id === playerId;
  const hostPlayer = gameState.players.find((p) => p.id === gameState.host_id);
  const activeColor = gameState.active_color || "yellow";
  const themeClass = `theme-${activeColor}`;

  // Seat opponents in actual clockwise turn order relative to you
  const opponents = useMemo(() => {
    const players = gameState.players || [];
    const myIdx = players.findIndex((p) => p.id === playerId);
    if (myIdx === -1) return players.filter((p) => p.id !== playerId);
    const ordered = [];
    for (let step = 1; step < players.length; step++) {
      ordered.push(players[(myIdx + step) % players.length]);
    }
    return ordered;
  }, [gameState.players, playerId]);

  const seatPositions = useMemo(() => getSeatPositions(opponents.length), [opponents.length]);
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
            <span
              className={`variant-badge ${
                gameState.variant === "normal" ? "variant-badge--normal" : "variant-badge--nomercy"
              }`}
            >
              {gameState.variant === "normal" ? <CardsIcon size={12} /> : <FlameIcon size={12} />}
              {gameState.variant === "normal" ? "Normal" : "No Mercy"}
            </span>
            <span className="active-color-pill">
              <span className="color-dot" />
              {activeColor}
            </span>
            <span
              key={`dir-pill-${flipKey}`}
              className={`direction-pill ${flipKey > 0 ? "direction-pill--flash" : ""}`}
              title="Turn order direction"
            >
              <span
                className={`direction-pill-icon ${
                  gameState.direction === -1 ? "direction-pill-icon--ccw" : "direction-pill-icon--cw"
                }`}
              >
                <RotateIcon size={14} ccw={gameState.direction === -1} />
              </span>
              {gameState.direction === 1 ? "Clockwise" : "Counter-CW"}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              className="btn btn-ghost chat-toggle-fab"
              onClick={() => {
                setDismissedChatLen(chat.length);
                setMobileChatOpen((v) => !v);
              }}
            >
              <ChatIcon size={14} /> Chat ({chat.length})
            </button>
            <button type="button" onClick={onLeave} className="btn btn-ghost">
              <LogoutIcon size={14} /> Exit
            </button>
          </div>
        </header>

        {/* Top-right toast preview when chat is hidden and a new message arrives */}
        {latestChatMsg && (
          <button
            key={chat.length}
            type="button"
            className="chat-toast"
            onClick={() => {
              setDismissedChatLen(chat.length);
              setMobileChatOpen(true);
            }}
            aria-label={`New message from ${latestChatMsg.sender}: ${latestChatMsg.text}. Click to open chat.`}
          >
            <span className="chat-toast-icon">
              <ChatIcon size={14} />
            </span>
            <span className="chat-toast-body">
              <span className="chat-toast-sender">{latestChatMsg.sender}</span>
              <span className="chat-toast-text">{latestChatMsg.text}</span>
            </span>
          </button>
        )}

        {/* Main Arena */}
        <main className="game-main">
          <div className="table-stage">
            {/* Circular Table Stage: Opponents curved around the felt oval */}
            <div
              className={`table-ring-stage ${
                opponents.length <= 1 ? "table-ring-stage--single" : ""
              }`}
            >
              <div className="opponents-layer">
                {opponents.map((p, idx) => {
                  const isTurn = gameState.current_turn === p.id && gameState.status === "playing";
                  const isUno = !p.eliminated && p.card_count === 1;
                  const isDanger = mercyLimit > 0 && p.card_count >= mercyLimit - 5 && !p.eliminated;
                  const pos = seatPositions[idx] || { x: 50, y: 12, mobileY: 0 };

                  return (
                    <div
                      key={p.id}
                      className={`opponent-pod ${isTurn ? "opponent-pod--active" : ""} ${
                        p.eliminated ? "opponent-pod--eliminated" : ""
                      }`}
                      style={{
                        "--seat-x": `${pos.x}%`,
                        "--seat-y": `${pos.y}%`,
                        "--mobile-arc-y": `${pos.mobileY}px`,
                      }}
                    >
                      {isUno && (
                        <span
                          className={`uno-callout-badge ${
                            p.uno_safe ? "uno-callout-badge--safe" : ""
                          }`}
                        >
                          {p.uno_safe ? "UNO ✓" : "UNO!"}
                        </span>
                      )}

                      <div className="opponent-header">
                        <PlayerAvatar name={p.name} isBot={p.is_bot} size="sm" seed={p.id} />
                        <div style={{ minWidth: 0 }}>
                          <div className="opponent-name">
                          {p.id === gameState.host_id && (
                            <span className="inline-host-crown" title="Host">
                              <CrownIcon size={11} />
                            </span>
                          )}
                          {p.name}
                        </div>
                          <div className="opponent-meta">
                            {p.is_bot && <BotIcon size={11} />}
                            <span>
                              {p.left
                                ? "Left"
                                : p.eliminated
                                ? "Eliminated"
                                : isTurn
                                ? "Playing..."
                                : p.is_bot
                                ? "Bot"
                                : "Player"}
                            </span>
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

                      {p.eliminated && (
                        <span className="eliminated-stamp">
                          {p.left ? "LEFT · OUT" : "OUT"}
                        </span>
                      )}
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

                <div className="felt-oval" ref={feltOvalRef}>
                  <OrbitRing
                    containerRef={feltOvalRef}
                    direction={gameState.direction}
                    activeColor={activeColor}
                    flipKey={flipKey}
                  />

                  {/* Compact direction pill tucked on the lower rail */}
                  <span
                    key={`rail-dir-${flipKey}`}
                    className={`reverse-flash-pill ${flipKey > 0 ? "reverse-flash-pill--pop" : ""}`}
                  >
                    <RotateIcon size={12} ccw={gameState.direction === -1} />
                    {gameState.direction === 1 ? "CW ↻" : "CCW ↺"}
                  </span>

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
            </div>

            {/* Live Action Captions */}
            <LiveCaptions events={gameState.events} />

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

          {/* Side Chat (becomes a full bottom-sheet drawer on mobile) */}
          {mobileChatOpen && (
            <div
              className="chat-backdrop"
              onClick={() => {
                setDismissedChatLen(chat.length);
                setMobileChatOpen(false);
              }}
              aria-hidden="true"
            />
          )}
          <aside className={`chat-panel ${mobileChatOpen ? "" : "chat-panel--collapsed"}`}>
            <div className="chat-header">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <ChatIcon size={14} /> Table Chat ({chat.length})
              </span>
              <button
                type="button"
                className="chat-close-btn"
                onClick={() => {
                  setDismissedChatLen(chat.length);
                  setMobileChatOpen(false);
                }}
                aria-label="Close chat"
              >
                ×
              </button>
            </div>
            <div className="chat-messages" ref={chatListRef}>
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
          {gameState.uno_window && gameState.status === "playing" && (
            <UnoCallButton
              key={gameState.uno_window.token}
              unoWindow={gameState.uno_window}
              onCallUno={onCallUno}
            />
          )}

          <div className="hand-meta-bar">
            <span className="hand-count-label">
              <CardsIcon size={14} /> Your Hand ({myCount})
            </span>

            {myCount === 1 && gameState.you_called_uno && (
              <span className="uno-safe-pill">UNO SAFE ✓</span>
            )}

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
                      "--slot-overlap": `${overlapPx}px`,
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
                {isHost ? (
                  <button
                    type="button"
                    onClick={onStartGame}
                    className="btn btn-gold"
                    style={{ flex: 1 }}
                  >
                    <PlayIcon size={15} /> Play Again
                  </button>
                ) : (
                  <div className="waiting-host-pill" style={{ flex: 1 }}>
                    <CrownIcon size={13} />
                    <span>Waiting for {hostPlayer?.name || "host"}...</span>
                  </div>
                )}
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
