const COLOR_HEX = {
  red: "#ef233c",
  blue: "#1d7afc",
  green: "#16b868",
  yellow: "#f5b800",
  wild: "#111827",
};

const CORNER_LABELS = {
  skip: "⊘",
  reverse: "⇄",
  draw2: "+2",
  draw4: "+4",
  discard_all: "ALL",
  wild: "W",
  wild_draw4: "+4",
  wild_draw6: "+6",
  wild_draw10: "+10",
  wild_reverse_draw4: "⇄+4",
  wild_color_roulette: "◎",
};

function SkipIcon({ color }) {
  return (
    <svg viewBox="0 0 64 64" width="64%" height="64%" aria-hidden="true">
      <circle
        cx="32"
        cy="32"
        r="21"
        fill="none"
        stroke="#111318"
        strokeWidth="12"
      />
      <circle
        cx="32"
        cy="32"
        r="21"
        fill="none"
        stroke={color}
        strokeWidth="7.5"
      />
      <line
        x1="17"
        y1="47"
        x2="47"
        y2="17"
        stroke="#111318"
        strokeWidth="11.5"
        strokeLinecap="round"
      />
      <line
        x1="17"
        y1="47"
        x2="47"
        y2="17"
        stroke={color}
        strokeWidth="7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ReverseIcon({ color }) {
  return (
    <svg viewBox="0 0 64 64" width="68%" height="68%" aria-hidden="true">
      {/* Top-right arrow */}
      <g>
        <path
          d="M14 27 L41 27 L41 18 L55 30 L41 42 L41 33 L14 33 Z"
          fill="#111318"
          stroke="#111318"
          strokeWidth="3.5"
          strokeLinejoin="round"
          transform="translate(-4 -8) rotate(-18 32 32)"
        />
        <path
          d="M14 27 L41 27 L41 18 L55 30 L41 42 L41 33 L14 33 Z"
          fill={color}
          transform="translate(-4 -8) rotate(-18 32 32)"
        />
      </g>
      {/* Bottom-left arrow */}
      <g>
        <path
          d="M50 37 L23 37 L23 46 L9 34 L23 22 L23 31 L50 31 Z"
          fill="#111318"
          stroke="#111318"
          strokeWidth="3.5"
          strokeLinejoin="round"
          transform="translate(4 8) rotate(-18 32 32)"
        />
        <path
          d="M50 37 L23 37 L23 46 L9 34 L23 22 L23 31 L50 31 Z"
          fill={color}
          transform="translate(4 8) rotate(-18 32 32)"
        />
      </g>
    </svg>
  );
}

function StackedCardsIcon({ colors, countText, showReverse = false }) {
  const fills = colors.length === 4
    ? ["#ef233c", "#1d7afc", "#16b868", "#ffca28"]
    : colors;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: "100%",
      }}
    >
      <svg viewBox="0 0 80 62" width="88%" height="58%" aria-hidden="true">
        {fills.map((fill, idx) => {
          const offset = idx - (fills.length - 1) / 2;
          const tx = 28 + offset * 9;
          const ty = 12 - Math.abs(offset) * 2 + (idx % 2 === 0 ? 1 : -1);
          const rot = offset * 11;
          return (
            <g
              key={idx}
              transform={`translate(${tx}, ${ty}) rotate(${rot} 12 18)`}
            >
              <rect
                x="0"
                y="0"
                width="24"
                height="34"
                rx="4"
                fill="#111318"
                transform="translate(1.5 2)"
              />
              <rect
                x="0"
                y="0"
                width="24"
                height="34"
                rx="4"
                fill={fill}
                stroke="#ffffff"
                strokeWidth="2.4"
              />
            </g>
          );
        })}
        {showReverse && (
          <path
            d="M16 48 L36 48 L36 43 L46 51 L36 59 L36 54 L16 54 Z"
            fill="#ffffff"
            stroke="#111318"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        )}
      </svg>
      <span className="uno-card-badge uno-card-badge--big">{countText}</span>
    </div>
  );
}

function DiscardAllIcon({ color }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
      }}
    >
      <svg viewBox="0 0 72 52" width="80%" height="52%" aria-hidden="true">
        {[-12, -4, 4, 12].map((dx, i) => (
          <rect
            key={i}
            x={26 + dx}
            y={8 + (i % 2) * 3}
            width="19"
            height="28"
            rx="3.5"
            fill={color}
            stroke="#111318"
            strokeWidth="2.2"
            transform={`rotate(${dx * 1.6} 36 22)`}
          />
        ))}
        <path
          d="M18 42 L54 42"
          stroke="#111318"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M46 35 L55 42 L46 49"
          fill="none"
          stroke="#111318"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="uno-card-badge">ALL</span>
    </div>
  );
}

function RouletteIcon() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
      }}
    >
      <svg viewBox="0 0 64 64" width="76%" height="76%" aria-hidden="true">
        <circle cx="32" cy="32" r="24" fill="#111318" stroke="#fff" strokeWidth="2.5" />
        <path d="M32 32 L32 10 A22 22 0 0 1 54 32 Z" fill="#ef233c" />
        <path d="M32 32 L54 32 A22 22 0 0 1 32 54 Z" fill="#ffca28" />
        <path d="M32 32 L32 54 A22 22 0 0 1 10 32 Z" fill="#16b868" />
        <path d="M32 32 L10 32 A22 22 0 0 1 32 10 Z" fill="#1d7afc" />
        <circle cx="32" cy="32" r="9" fill="#111318" stroke="#fff" strokeWidth="2.5" />
        <circle cx="32" cy="32" r="3.5" fill="#ffd747" />
        <polygon points="32,2 27,13 37,13" fill="#ffffff" stroke="#111318" strokeWidth="1.5" />
      </svg>
      <span className="uno-card-badge" style={{ fontSize: "calc(var(--card-w) * 0.13)" }}>
        ROULETTE
      </span>
    </div>
  );
}

function CardArtwork({ color, value }) {
  const accent = COLOR_HEX[color] || "#111318";

  if (value === "skip") {
    return <SkipIcon color={accent} />;
  }
  if (value === "reverse") {
    return <ReverseIcon color={accent} />;
  }
  if (value === "draw2") {
    return <StackedCardsIcon colors={[accent, accent]} countText="+2" />;
  }
  if (value === "draw4") {
    return <StackedCardsIcon colors={[accent, accent, accent]} countText="+4" />;
  }
  if (value === "discard_all") {
    return <DiscardAllIcon color={accent} />;
  }
  if (value === "wild") {
    return (
      <span
        className="uno-card-badge"
        style={{
          fontSize: "calc(var(--card-w) * 0.19)",
          padding: "4px 10px",
          letterSpacing: "0.08em",
        }}
      >
        WILD
      </span>
    );
  }
  if (value === "wild_draw4") {
    return (
      <StackedCardsIcon
        colors={["#ef233c", "#1d7afc", "#16b868", "#ffca28"]}
        countText="+4"
      />
    );
  }
  if (value === "wild_draw6") {
    return (
      <StackedCardsIcon
        colors={["#ef233c", "#1d7afc", "#16b868", "#ffca28"]}
        countText="+6"
      />
    );
  }
  if (value === "wild_draw10") {
    return (
      <StackedCardsIcon
        colors={["#ef233c", "#1d7afc", "#16b868", "#ffca28"]}
        countText="+10"
      />
    );
  }
  if (value === "wild_reverse_draw4") {
    return (
      <StackedCardsIcon
        colors={["#ef233c", "#1d7afc", "#16b868", "#ffca28"]}
        countText="⇄ +4"
        showReverse
      />
    );
  }
  if (value === "wild_color_roulette") {
    return <RouletteIcon />;
  }

  // Numbers 0-9 (underline 6 and 9 for unmistakable clarity)
  const needsUnderline = value === "6" || value === "9";
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <span className="uno-card-numeral">{value}</span>
      {needsUnderline && (
        <span
          className="uno-card-numeral-underline"
          style={{ color: accent }}
        />
      )}
    </div>
  );
}

export default function Card({
  card,
  onClick,
  disabled = false,
  size = "md",
  playable,
  isHand = false,
  pop = false,
  style,
  className = "",
}) {
  if (!card) return null;

  const isWild = card.color === "wild";
  const colorClass = `uno-card--${card.color || "wild"}`;
  const sizeClass = size === "md" ? "" : `uno-card--${size}`;
  const cornerLabel = CORNER_LABELS[card.value] || String(card.value).toUpperCase();

  const stateClass = isHand
    ? playable
      ? "uno-card--hand uno-card--playable"
      : "uno-card--hand uno-card--unplayable"
    : "";

  const Tag = onClick ? "button" : "div";

  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={disabled ? undefined : onClick}
      disabled={onClick ? disabled : undefined}
      style={style}
      className={`uno-card ${colorClass} ${sizeClass} ${stateClass} ${
        pop ? "uno-card--pop" : ""
      } ${className}`}
      aria-label={`${card.color} ${card.value}`}
    >
      <div className="uno-card-face">
        <div className={`uno-card-oval ${isWild ? "uno-card-oval--wild" : ""}`} />
        <span className="uno-card-corner uno-card-corner--tl">{cornerLabel}</span>
        <div className="uno-card-center">
          <CardArtwork color={card.color} value={card.value} />
        </div>
        <span className="uno-card-corner uno-card-corner--br">{cornerLabel}</span>
        <div className="uno-card-gloss" />
      </div>
    </Tag>
  );
}

export function CardBack({ size = "md", className = "", style }) {
  const sizeClass = size === "md" ? "" : `uno-card--${size}`;
  return (
    <div className={`uno-card uno-card-back ${sizeClass} ${className}`} style={style} aria-hidden="true">
      <div className="uno-card-face">
        <div className="uno-card-back-oval" />
        <span className="uno-card-back-logo">UNO</span>
        <div className="uno-card-gloss" />
      </div>
    </div>
  );
}
