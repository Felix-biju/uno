const AVATAR_GRADIENTS = [
  "linear-gradient(135deg, #ff416c, #ff4b2b)",
  "linear-gradient(135deg, #2193b0, #1d7afc)",
  "linear-gradient(135deg, #16b868, #0f766e)",
  "linear-gradient(135deg, #f59e0b, #d97706)",
  "linear-gradient(135deg, #8b5cf6, #6d28d9)",
  "linear-gradient(135deg, #ec4899, #be185d)",
];

function getAvatarGradient(seed = "") {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
}

export function PlayerAvatar({ name = "?", isBot = false, size = "md", seed }) {
  const initials = (name || "?").trim().slice(0, 1).toUpperCase();
  const bg = isBot
    ? "linear-gradient(135deg, #334155, #0f172a)"
    : getAvatarGradient(seed || name);

  return (
    <div
      className={`avatar-circle ${size === "sm" ? "avatar-circle--sm" : ""}`}
      style={{ background: bg }}
      aria-hidden="true"
    >
      {isBot ? <BotIcon size={size === "sm" ? 18 : 22} /> : initials}
    </div>
  );
}

export function BotIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2v4" />
      <rect x="4" y="8" width="16" height="12" rx="4" />
      <circle cx="9" cy="14" r="1.4" fill="currentColor" />
      <circle cx="15" cy="14" r="1.4" fill="currentColor" />
      <path d="M2 14h2" />
      <path d="M20 14h2" />
    </svg>
  );
}

export function UsersIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

export function FlameIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2s4.5 4.2 4.5 9a4.5 4.5 0 1 1-9 0c0-2 1-4.1 2-5.4 0 1.8.8 2.9 1.6 3.2C10.9 6.6 12 2 12 2z" />
    </svg>
  );
}

export function SwapIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m16 3 4 4-4 4" />
      <path d="M20 7H4" />
      <path d="m8 21-4-4 4-4" />
      <path d="M4 17h16" />
    </svg>
  );
}

export function RotateIcon({ size = 16, ccw = false }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={ccw ? { transform: "scaleX(-1)" } : undefined}
    >
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </svg>
  );
}

export function SkullIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2a8 8 0 0 0-8 8c0 3.1 1.7 5.7 4 7v3a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-3c2.3-1.3 4-3.9 4-7a8 8 0 0 0-8-8z" />
      <circle cx="9.2" cy="11" r="1.4" fill="currentColor" />
      <circle cx="14.8" cy="11" r="1.4" fill="currentColor" />
      <path d="M10 17v4" />
      <path d="M14 17v4" />
    </svg>
  );
}

export function TrophyIcon({ size = 48 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <path d="M18 12h28v16c0 9-6.3 16-14 16s-14-7-14-16V12z" fill="#ffd747" stroke="#9c6a00" strokeWidth="3" />
      <path d="M18 18h-7c0 9 3.2 14 9 14" stroke="#ffd747" strokeWidth="4" strokeLinecap="round" />
      <path d="M46 18h7c0 9-3.2 14-9 14" stroke="#ffd747" strokeWidth="4" strokeLinecap="round" />
      <rect x="27" y="44" width="10" height="8" rx="2" fill="#f59e0b" />
      <rect x="19" y="52" width="26" height="6" rx="3" fill="#fbbf24" stroke="#9c6a00" strokeWidth="2.5" />
      <polygon points="32,20 34.8,25.6 41,26.5 36.5,30.8 37.6,37 32,34.1 26.4,37 27.5,30.8 23,26.5 29.2,25.6" fill="#fff7cc" />
    </svg>
  );
}

export function CopyIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

export function CheckIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

export function ChatIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

export function LogoutIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

export function CardsIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="12" height="16" rx="2" />
      <path d="M9 3h10a2 2 0 0 1 2 2v12" />
    </svg>
  );
}

export function PlayIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <polygon points="6,4 20,12 6,20" />
    </svg>
  );
}

export function CrownIcon({ size = 13 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M3 18h18l-1.5-10.5-5 4.2L12 5l-2.5 6.7-5-4.2L3 18zm1 2a1 1 0 0 0 0 2h16a1 1 0 1 0 0-2H4z" />
    </svg>
  );
}

export function CloseIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}
