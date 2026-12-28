import Card from "./Cards";
import {
  BotIcon,
  CardsIcon,
  FlameIcon,
  PlayIcon,
  RotateIcon,
  SkullIcon,
  SwapIcon,
  UsersIcon,
} from "./Icons";

const RULE_ITEMS = [
  {
    key: "stack_draw_cards",
    title: "Stack Draw Cards",
    sub: "+2 / +4 / +6 / +10 chains",
    bg: "linear-gradient(135deg, #ef4444, #b91c1c)",
    icon: <FlameIcon size={15} />,
  },
  {
    key: "seven_swap",
    title: "7's Swap Hands",
    sub: "Trade hands with any player",
    bg: "linear-gradient(135deg, #3b82f6, #1d4ed8)",
    icon: <SwapIcon size={15} />,
  },
  {
    key: "zero_pass",
    title: "0's Pass Hands",
    sub: "Everyone passes in turn order",
    bg: "linear-gradient(135deg, #10b981, #047857)",
    icon: <RotateIcon size={15} />,
  },
];

export default function HomeView({
  name,
  setName,
  roomInput,
  setRoomInput,
  mode,
  setMode,
  variant,
  onVariantChange,
  maxPlayers,
  setMaxPlayers,
  rules,
  setRules,
  onCreateRoom,
  onJoinRoom,
}) {
  return (
    <div className="felt-bg">
      {/* Ambient floating cards */}
      <div className="floating-deco" aria-hidden="true">
        <div
          className="floating-card-wrap"
          style={{ top: "6%", left: "4%", "--r": "-18deg", "--dur": "8.5s" }}
        >
          <Card card={{ color: "red", value: "draw2" }} size="lg" />
        </div>
        <div
          className="floating-card-wrap"
          style={{ bottom: "7%", left: "7%", "--r": "14deg", "--dur": "7.2s", "--delay": "-2s" }}
        >
          <Card card={{ color: "blue", value: "reverse" }} size="lg" />
        </div>
        <div
          className="floating-card-wrap"
          style={{ top: "8%", right: "5%", "--r": "20deg", "--dur": "9s", "--delay": "-1s" }}
        >
          <Card card={{ color: "wild", value: "wild_draw4" }} size="lg" />
        </div>
        <div
          className="floating-card-wrap"
          style={{ bottom: "6%", right: "6%", "--r": "-16deg", "--dur": "7.8s", "--delay": "-3s" }}
        >
          <Card card={{ color: "yellow", value: "7" }} size="lg" />
        </div>
      </div>

      <div className="screen-center">
        <div className="home-shell">
          {/* Left Hero Visual */}
          <section className="hero-showcase">
            <div className="uno-brand-plaque">
              <span className="uno-brand-word">UNO</span>
              <span className="uno-brand-live">Live</span>
            </div>

            <div className="hero-fan" aria-hidden="true">
              <div
                className="hero-fan-card"
                style={{ transform: "translate(-78px, 18px) rotate(-24deg)" }}
              >
                <Card card={{ color: "red", value: "skip" }} />
              </div>
              <div
                className="hero-fan-card"
                style={{ transform: "translate(-38px, 4px) rotate(-11deg)" }}
              >
                <Card card={{ color: "green", value: "reverse" }} />
              </div>
              <div
                className="hero-fan-card"
                style={{ transform: "translate(4px, -6px) rotate(1deg)", zIndex: 4 }}
              >
                <Card card={{ color: "wild", value: "wild_color_roulette" }} />
              </div>
              <div
                className="hero-fan-card"
                style={{ transform: "translate(46px, 4px) rotate(13deg)", zIndex: 3 }}
              >
                <Card card={{ color: "blue", value: "draw4" }} />
              </div>
              <div
                className="hero-fan-card"
                style={{ transform: "translate(84px, 18px) rotate(25deg)", zIndex: 2 }}
              >
                <Card card={{ color: "yellow", value: "0" }} />
              </div>
            </div>

            <p className="hero-tagline">
              High-voltage multiplayer &amp; AI card battles with stacking chaos,
              hand swaps, and mercy eliminations.
            </p>

            <div className="hero-feature-pills">
              <span className="feature-pill">
                <FlameIcon size={13} /> Up to +10 Stacks
              </span>
              <span className="feature-pill">
                <BotIcon size={13} /> Smart Bots
              </span>
              <span className="feature-pill">
                <UsersIcon size={13} /> Live Rooms
              </span>
            </div>
          </section>

          {/* Right Form Card */}
          <section className="glass-panel">
            <div>
              <label className="field-label" htmlFor="player-name-input">
                Your Nickname
              </label>
              <input
                id="player-name-input"
                type="text"
                placeholder="Enter your table name..."
                value={name}
                maxLength={20}
                onChange={(e) => setName(e.target.value)}
                className="text-input"
              />
            </div>

            <div>
              <span className="field-label">Game Mode</span>
              <div className="mode-grid">
                <button
                  type="button"
                  onClick={() => onVariantChange("normal")}
                  className={`mode-card ${variant === "normal" ? "mode-card--active-blue" : ""}`}
                >
                  <CardsIcon size={22} />
                  <span>Normal</span>
                  <span className="mode-card-sub">Classic deck • No KO</span>
                </button>
                <button
                  type="button"
                  onClick={() => onVariantChange("no_mercy")}
                  className={`mode-card ${variant === "no_mercy" ? "mode-card--active-red" : ""}`}
                >
                  <FlameIcon size={22} />
                  <span>No Mercy</span>
                  <span className="mode-card-sub">+10 stacks • 25 KO</span>
                </button>
              </div>
            </div>

            <div>
              <span className="field-label">Players</span>
              <div className="mode-grid">
                <button
                  type="button"
                  onClick={() => setMode("human_only")}
                  className={`mode-card ${mode === "human_only" ? "mode-card--active-blue" : ""}`}
                >
                  <UsersIcon size={22} />
                  <span>Humans Only</span>
                  <span className="mode-card-sub">Friends &amp; players</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode("mixed")}
                  className={`mode-card ${mode === "mixed" ? "mode-card--active-green" : ""}`}
                >
                  <BotIcon size={22} />
                  <span>Allow Bots</span>
                  <span className="mode-card-sub">Fill seats with AI</span>
                </button>
              </div>
            </div>

            <div>
              <span className="field-label">Max Players ({maxPlayers})</span>
              <div className="max-players-grid">
                {[2, 3, 4, 6, 8, 10].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setMaxPlayers(num)}
                    className={`max-player-pill ${
                      maxPlayers === num ? "max-player-pill--active" : ""
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            {variant === "normal" ? (
              <div className="rules-box">
                <span className="field-label" style={{ marginBottom: 2 }}>
                  Classic UNO Rules
                </span>
                <div className="rule-row" style={{ cursor: "default" }}>
                  <span className="rule-info">
                    <span
                      className="rule-icon-badge"
                      style={{ background: "linear-gradient(135deg, #2563eb, #1d4ed8)" }}
                    >
                      <CardsIcon size={15} />
                    </span>
                    <span className="rule-text">
                      <span className="rule-title">Standard 108-Card Deck</span>
                      <span className="rule-sub">
                        0–9, Skip, Reverse, +2, Wild &amp; Wild +4 only — no +6/+10, no swaps, no KO
                      </span>
                    </span>
                  </span>
                </div>
              </div>
            ) : (
              <div className="rules-box">
                <span className="field-label" style={{ marginBottom: 2 }}>
                  No Mercy Rules
                </span>
                {RULE_ITEMS.map(({ key, title, sub, bg, icon }) => (
                  <label key={key} className="rule-row">
                    <span className="rule-info">
                      <span className="rule-icon-badge" style={{ background: bg }}>
                        {icon}
                      </span>
                      <span className="rule-text">
                        <span className="rule-title">{title}</span>
                        <span className="rule-sub">{sub}</span>
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      className="toggle-input"
                      checked={rules[key]}
                      onChange={(e) => setRules({ ...rules, [key]: e.target.checked })}
                    />
                    <span className="toggle-track">
                      <span className="toggle-thumb" />
                    </span>
                  </label>
                ))}

                <label className="rule-row">
                  <span className="rule-info">
                    <span
                      className="rule-icon-badge"
                      style={{ background: "linear-gradient(135deg, #f59e0b, #b45309)" }}
                    >
                      <SkullIcon size={15} />
                    </span>
                    <span className="rule-text">
                      <span className="rule-title">25-Card Mercy Rule</span>
                      <span className="rule-sub">Eliminated at 25+ cards</span>
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    className="toggle-input"
                    checked={rules.mercy_limit === 25}
                    onChange={(e) =>
                      setRules({ ...rules, mercy_limit: e.target.checked ? 25 : 0 })
                    }
                  />
                  <span className="toggle-track">
                    <span className="toggle-thumb" />
                  </span>
                </label>
              </div>
            )}

            <button
              type="button"
              disabled={!name.trim()}
              onClick={() => onCreateRoom(mode, rules, name, variant, maxPlayers)}
              className="btn btn-primary"
              style={{ width: "100%", padding: "13px 18px", fontSize: "1rem" }}
            >
              <PlayIcon size={16} /> Create New Room
            </button>

            <div className="join-row">
              <input
                type="text"
                placeholder="CODE"
                value={roomInput}
                maxLength={6}
                onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                className="text-input join-code-input"
              />
              <button
                type="button"
                disabled={!name.trim() || !roomInput.trim()}
                onClick={() => onJoinRoom(roomInput, name)}
                className="btn btn-gold"
                style={{ minWidth: 112 }}
              >
                Join Room
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
