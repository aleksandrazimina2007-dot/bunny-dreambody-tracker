export default function Bunny({ size = 72, mood = 'happy' }: { size?: number; mood?: 'happy' | 'shy' | 'sleepy' }) {
  const closedEyes = mood === 'sleepy';
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="Bunny">
      <ellipse cx="36" cy="26" rx="9" ry="24" fill="#f6b8cc" transform="rotate(-12 36 26)" />
      <ellipse cx="36" cy="27" rx="4.5" ry="16" fill="#fddde8" transform="rotate(-12 36 27)" />
      <ellipse cx="64" cy="26" rx="9" ry="24" fill="#f6b8cc" transform="rotate(12 64 26)" />
      <ellipse cx="64" cy="27" rx="4.5" ry="16" fill="#fddde8" transform="rotate(12 64 27)" />
      <defs>
        <radialGradient id="bunnyGlow" cx="0.35" cy="0.3" r="0.9">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="62" r="30" fill="#fbcfe0" />
      <circle cx="50" cy="62" r="30" fill="url(#bunnyGlow)" opacity="0.5" />
      {closedEyes ? (
        <g>
          <path d="M36 60 q5 4 10 0" stroke="#5b4450" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M54 60 q5 4 10 0" stroke="#5b4450" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <circle cx="40" cy="60" r="6" fill="#5b4450" />
          <circle cx="60" cy="60" r="6" fill="#5b4450" />
          <circle cx="42" cy="58" r="2" fill="#ffffff" />
          <circle cx="62" cy="58" r="2" fill="#ffffff" />
        </g>
      )}
      <path d="M48 69 h4 l-2 2.5 z" fill="#e58aa8" />
      {mood === 'shy' ? (
        <path d="M46 74 q4 3 8 0" stroke="#a9687f" strokeWidth="2" fill="none" strokeLinecap="round" />
      ) : (
        <g>
          <path d="M44 73 q3 3 6 1" stroke="#a9687f" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M56 73 q-3 3 -6 1" stroke="#a9687f" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      )}
      <ellipse cx="32" cy="68" rx="5" ry="3.4" fill="#f8a8c2" opacity="0.55" />
      <ellipse cx="68" cy="68" rx="5" ry="3.4" fill="#f8a8c2" opacity="0.55" />
    </svg>
  );
}
